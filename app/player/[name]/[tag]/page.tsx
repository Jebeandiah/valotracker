import { getPlayer } from "@/lib/db/players"
import { notFound } from "next/navigation"
import { db } from "@/lib/db/drizzle"
import { matchPlayers, matches } from "@/lib/db/schema"
import { eq, sql,  and, desc} from "drizzle-orm"
import AgentMapStats from "@/components/AgentMapStats"
import { ID_TO_MAP, ID_TO_SEASON } from "@/lib/valorantmappings"
import SeasonSelect from "@/components/SeasonSelect"
import PlayerStatsClient from "@/components/PlayerStatsClient"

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

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ name: string; tag: string }>
}) {
  const { name, tag } = await params
  const player = await getPlayer(name, tag)
  if (!player) notFound()

  let seasonIDs = await db
  .selectDistinct({
    season: matches.season_id,
  })
  .from(matchPlayers)
  .innerJoin(matches, eq(matchPlayers.match_id, matches.match_id))
  .where(eq(matchPlayers.puuid, player.puuid))
  .orderBy(desc(matches.season_id));
  // Fetch stats grouped by agent and map
  const rawStats = await db
    .select({
      season_id: matches.season_id,
      agent_id: matchPlayers.agent_id,
      map_id: matches.map_id,
      games: sql<string>`count(distinct ${matches.match_id})`,
      atk_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} ELSE ${matches.blue_a_wins} END)`,
      atk_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_a_wins} + ${matches.blue_d_wins} ELSE ${matches.blue_a_wins} + ${matches.red_d_wins} END)`,
      def_rounds_won: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} ELSE ${matches.blue_d_wins} END)`,
      def_rounds_played: sql<string>`sum(CASE WHEN ${matchPlayers.team_id} = true THEN ${matches.red_d_wins} + ${matches.blue_a_wins} ELSE ${matches.blue_d_wins} + ${matches.red_a_wins} END)`,
    })
    .from(matchPlayers)
    .innerJoin(matches, eq(matchPlayers.match_id, matches.match_id))
    .where(eq(matchPlayers.puuid, player.puuid))
    .groupBy(matchPlayers.agent_id, matches.map_id, matches.season_id)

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

  // Sort maps alphabetically
  const formattedStats = Object.values(mapGroupsRecord).sort((a, b) =>
    a.map_name.localeCompare(b.map_name)
  )

  return (
    
    <div className="bg-zinc-950 min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-8 overscroll-contain">
        <div className=" ">
          <PlayerStatsClient playerName={`${player.name}#${player.tag}`} seasons={seasons} allStats={formattedStats}/>
        {/* <h1 className="flex items-center justify-between text-zinc-100 text-2xl font-bold font-mono mb-8">
          {player.name}#{player.tag}   <SeasonSelect options={seasons}/>

        </h1> */}
        </div>

        {/* <AgentMapStats mapGroups={formattedStats} /> */}
      </div>
    </div>
  )
}