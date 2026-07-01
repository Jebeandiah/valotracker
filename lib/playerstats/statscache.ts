"use server"


import { cacheTag } from 'next/cache';
import { db } from '../db/drizzle';
import { matchPlayers, matches } from '../db/schema'
import { eq, sql,  and, desc} from "drizzle-orm"
import { ID_TO_MAP, ID_TO_SEASON } from "../valorantmappings"
// Wrap your database query inside unstable_cache
export interface AgentStat {
  agent_id: number
  games: number
  atk_rounds_won: number
  atk_rounds_played: number
  def_rounds_won: number
  def_rounds_played: number
}

export interface MapGroup {
  season_id: number
  map_id: number
  map_name: string
  total_games: number
  atk_rounds_won: number
  atk_rounds_played: number
  def_rounds_won: number
  def_rounds_played: number
  agents: AgentStat[]
}
import { updateTag } from "next/cache";

export async function invalidatePlayerCache(puuid: string) {
  updateTag(puuid);
}
export async function getCachedStats (puuid: any) {
  "use cache"
  // console.log("TAGGING WITH:", JSON.stringify(puuid))
  cacheTag(puuid)

  // console.log("cache regen..."); // Only prints on a cache miss
// const [{ count }] = await db
//   .select({ count: sql<number>`count(*)` })
//   .from(matches);

//  const rand = Math.random()
//   console.log("ACTUALLY RUNNING:", rand, Date.now())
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
    games: sql<number>`count(distinct ${matches.match_id})`, // Cast to number directly here if possible
  atk_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} ELSE ${matches.blue_a_wins} END)`,
      atk_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} + ${matches.blue_d_wins} ELSE ${matches.blue_a_wins} + ${matches.red_d_wins} END)`,
      def_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} ELSE ${matches.blue_d_wins} END)`,
      def_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} + ${matches.blue_a_wins} ELSE ${matches.blue_d_wins} + ${matches.red_a_wins} END)`,
    
    // ... rest of your select fields
  })
  .from(matchPlayers)
  .innerJoin(matches, eq(matchPlayers.match_index, matches.match_index))
  .where(eq(matchPlayers.puuid, puuid))
  .groupBy(matchPlayers.agent_id, matches.map_id, matches.season_id)
  // 🔥 Add this orderby: sorts by season/map groups, and ranks the highest-played agent first
  .orderBy(
    desc(matches.season_id), 
    desc(matches.map_id), 
    desc(sql`count(distinct ${matches.match_id})`)
  );
  // Transform and aggregate data by map
  const seasons = seasonIDs.map(s=>s.season)
  const mapGroupsRecord: Record<string, MapGroup> = {}
  for (const row of rawStats) {

    const games = Number(row.games || 0)
    const atkWon = Number(row.atk_rounds_won || 0)
    const atkPlayed = Number(row.atk_rounds_played || 0)
    const defWon = Number(row.def_rounds_won || 0)
    const defPlayed = Number(row.def_rounds_played || 0)

    const mapId = row.map_id;
    const seasonId = row.season_id;
    const key = `${seasonId}-${mapId}`;

    if (!mapGroupsRecord[key]) {
      mapGroupsRecord[key] = {
        season_id: seasonId,
        map_id: mapId,
        map_name: ID_TO_MAP[mapId] ?? `Map ${mapId}`,
        total_games: 0,
        atk_rounds_won: 0,
        atk_rounds_played: 0,
        def_rounds_won: 0,
        def_rounds_played: 0,
        agents: [],
      };
    }
    const group = mapGroupsRecord[key];
    // Add to top-level map totals safely (no double counting since 1 match = 1 agent per player)
    group.total_games += games
    group.atk_rounds_won += atkWon
    group.atk_rounds_played += atkPlayed
    group.def_rounds_won += defWon
    group.def_rounds_played += defPlayed

    // Push into nested agent stats array
    group.agents.push({
      agent_id: row.agent_id,
      games,
      atk_rounds_won: atkWon,
      atk_rounds_played: atkPlayed,
      def_rounds_won: defWon,
      def_rounds_played: defPlayed,
    })
  }
  // for (const group of Object.values(mapGroupsRecord)) {
  //    group.agents.sort((a,b)=> b.games-a.games)
  // }
  // Sort maps alphabetically
  const formattedStats = Object.values(mapGroupsRecord).sort((a, b) =>
    b.total_games-a.total_games
  )
    return {seasons:seasons, formattedStats:formattedStats}
  
 // 💡 CRITICAL: Make sure these parentheses are here to run the wrapper!
};