"use server"


import { cacheTag, cacheLife } from 'next/cache';
import { db } from '../db/drizzle';
import { matchPlayers, matches, aggregates } from '../db/schema'
import { eq, sql,  and, desc} from "drizzle-orm"
import { ID_TO_MAP, ID_TO_SEASON } from "../valorantmappings"
// Wrap your database query inside unstable_cache


export interface AgentStat {
  agent_id: number
  games: number
  a_won: number
  a_played: number
  d_won: number
  d_played: number
  agg_a_won: number
  agg_a_played: number
  agg_d_won: number
  agg_d_played: number
}

export interface MapGroup {
  season_id: number
  map_id: number
  map_name: string
  total_games: number
  a_won: number
  a_played: number
  d_won: number
  d_played: number
  agg_a_won: number
  agg_a_played: number
  agg_d_won: number
  agg_d_played: number
  agents: AgentStat[]
}
import { updateTag } from "next/cache";

export async function invalidatePlayerCache(puuid: string) {
  updateTag(puuid);
}

async function getCachedAggregates() {
  "use cache"

  cacheTag("aggregates")
  cacheLife({
    stale: 60 * 60 * 24 * 2,      // 48h — client/router-cache treats it as fresh, no request even hits the server
    revalidate: 60 * 60 * 24 * 2, // 48h — server-side: after this, next request triggers a background refresh
    expire: 60 * 60 * 24 * 7,     // hard ceiling — beyond this it's never served stale, always blocks for fresh data
  })

  const rawAggregates = await db
    .select({
      season_id: aggregates.season_id, 
      agent_id: aggregates.agent_id,
      map_id: aggregates.map_id,
      d_wins: aggregates.d_wins,
      d_played: aggregates.d_played,
      a_wins: aggregates.a_wins,
      a_played: aggregates.a_played,
    })
    .from(aggregates)

  const agentAggregateLookup = new Map<
    string,
    { a_wins: number, a_played: number, d_wins: number, d_played: number }
  >()

  const mapAggregateLookup = new Map<
    string,
    { a_wins: number, a_played: number, d_wins: number, d_played: number }
  >()

  for (const row of rawAggregates) {
    const agentKey = `${row.season_id}-${row.map_id}-${row.agent_id}`
    const aWins = Number(row.a_wins)
    const aPlayed = Number(row.a_played)
    const dWins = Number(row.d_wins)
    const dPlayed = Number(row.d_played)

    // Store per-agent global stats
    agentAggregateLookup.set(agentKey, {
      a_wins: aWins,
      a_played: aPlayed,
      d_wins: dWins,
      d_played: dPlayed,
    })

    // Sum up true global stats per map & season across ALL agents in the DB
    const mapKey = `${row.season_id}-${row.map_id}`
    const existingMap = mapAggregateLookup.get(mapKey) || { a_wins: 0, a_played: 0, d_wins: 0, d_played: 0 }
    mapAggregateLookup.set(mapKey, {
      a_wins: existingMap.a_wins + aWins,
      a_played: existingMap.a_played + aPlayed,
      d_wins: existingMap.d_wins + dWins,
      d_played: existingMap.d_played + dPlayed,
    })
  }

  return { agentAggregateLookup, mapAggregateLookup }
}

export async function getCachedStats (puuid: any) {
  "use cache"
  cacheTag(puuid)

  const seasonIDs = await db
    .selectDistinct({
      season: matches.season_id,
    })
    .from(matchPlayers)
    .innerJoin(matches, eq(matchPlayers.match_index, matches.match_index))
    .where(eq(matchPlayers.puuid, puuid))
    .orderBy(desc(matches.season_id));
    
  const rawStats = await db
    .select({
      season_id: matches.season_id,
      agent_id: matchPlayers.agent_id,
      map_id: matches.map_id,
      games: sql<number>`count(distinct ${matches.match_id})`,
      atk_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} ELSE ${matches.blue_a_wins} END)`,
      atk_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} + ${matches.blue_d_wins} ELSE ${matches.blue_a_wins} + ${matches.red_d_wins} END)`,
      def_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} ELSE ${matches.blue_d_wins} END)`,
      def_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} + ${matches.blue_a_wins} ELSE ${matches.blue_d_wins} + ${matches.red_a_wins} END)`,
    })
    .from(matchPlayers)
    .innerJoin(matches, eq(matchPlayers.match_index, matches.match_index))
    .where(eq(matchPlayers.puuid, puuid))
    .groupBy(matchPlayers.agent_id, matches.map_id, matches.season_id)
    .orderBy(
      desc(matches.season_id), 
      desc(matches.map_id), 
      desc(sql`count(distinct ${matches.match_id})`)
    );

  const seasons = seasonIDs.map(s => s.season)
  const mapGroupsRecord: Record<string, MapGroup> = {}
  
  // Fetch clean global lookups
  const { agentAggregateLookup, mapAggregateLookup } = await getCachedAggregates()

  for (const row of rawStats) {
    const games = Number(row.games || 0)
    const atkWon = Number(row.atk_rounds_won || 0)
    const atkPlayed = Number(row.atk_rounds_played || 0)
    const defWon = Number(row.def_rounds_won || 0)
    const defPlayed = Number(row.def_rounds_played || 0)

    const mapId = row.map_id;
    const seasonId = row.season_id;
    const key = `${seasonId}-${mapId}`;
    const agentKey = `${seasonId}-${mapId}-${row.agent_id}`

    if (!mapGroupsRecord[key]) {
      const globalMapStats = mapAggregateLookup.get(key)
      mapGroupsRecord[key] = {
        season_id: seasonId,
        map_id: mapId,
        map_name: ID_TO_MAP[mapId] ?? `Map ${mapId}`,
        total_games: 0,
        a_won: 0,
        a_played: 0,
        d_won: 0,
        d_played: 0,
        // Pull true global map benchmark totals once per map group
        agg_a_won: globalMapStats?.a_wins || atkWon,
        agg_a_played: globalMapStats?.a_played || atkPlayed,
        agg_d_won: globalMapStats?.d_wins || defWon,
        agg_d_played: globalMapStats?.d_played || defPlayed,
        agents: [],
      };
    }

    const group = mapGroupsRecord[key];
    group.total_games += games
    group.a_won += atkWon
    group.a_played += atkPlayed
    group.d_won += defWon
    group.d_played += defPlayed

    const globalAgentStats = agentAggregateLookup.get(agentKey)

    // Push into nested agent stats array using strictly global stats (defaulting to 0 instead of player stats)
    group.agents.push({
      agent_id: row.agent_id,
      games,
      a_won: atkWon,
      a_played: atkPlayed,
      d_won: defWon,
      d_played: defPlayed,
      agg_a_won: globalAgentStats?.a_wins || atkWon,
      agg_a_played: globalAgentStats?.a_played || atkPlayed,
      agg_d_won: globalAgentStats?.d_wins || defWon,
      agg_d_played: globalAgentStats?.d_played || defPlayed,
    })
  }

  return { seasons: seasons, stats: Object.values(mapGroupsRecord) }
};