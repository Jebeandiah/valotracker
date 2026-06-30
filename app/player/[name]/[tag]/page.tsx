// import { getPlayer } from "@/lib/db/players"
import { notFound } from "next/navigation"
// import { db } from "@/lib/db/drizzle"
// import { matchPlayers, matches } from "@/lib/db/schema"
// import { eq, sql,  and, desc} from "drizzle-orm"
// import { ID_TO_MAP, ID_TO_SEASON } from "@/lib/valorantmappings"
import PlayerStatsClient from "@/components/PlayerStatsClient"
import {getCachedStats} from "@/lib/playerstats/statscache"
import { getPlayer } from "@/lib/db/playerqueries"
import { Suspense } from "react"
import { after } from "node:test"
import { tryUpdatePlayer, updateExistingPlayerMatches } from "@/lib/db/playeractions"


export default async function PlayerPage({
  params,
}: {
  params: Promise<{ name: string; tag: string }>
}) {
  return (
    <div className="bg-zinc-950 min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <Suspense fallback={<div>Loading...</div>}>
          <PlayerStats params={params} />
        </Suspense>
      </div>
    </div>
  )
}

async function PlayerStats({
  params,
}: {
  params: Promise<{ name: string; tag: string }>
}) {
  const { name, tag } = await params
  const player = await getPlayer(name, tag)
  if (!player) notFound()
  // const success =await tryUpdatePlayer(name, tag);

  const { seasons, formattedStats } = await getCachedStats(player.puuid)
  return (
    <PlayerStatsClient
      player={player}
      seasons={seasons}
      allStats={formattedStats}
    />
  )
}