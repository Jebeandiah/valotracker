"use client";

import { useMemo, useState } from "react";
import SeasonSelect from "./SeasonSelect";
import AgentMapStats from "./AgentMapStats";
import type { AgentStat, MapGroup } from "@/lib/playerstats/statscache";
import {usePlayerPolling} from "@/lib/playerstats/playerpolling"
import { tryUpdatePlayer } from "@/lib/db/playeractions";

interface PlayerStatsClientProps {
  player: any;
  seasons: number[];
  allStats: MapGroup[];
}
function combinedStats(groups: MapGroup[]): MapGroup[] {
  const mapAcc = new Map<number, MapGroup>()
  const agentAcc = new Map<number, Map<number, AgentStat>>() // map_id -> agent_id -> stat

  for (const group of groups) {
    let target = agentAcc.get(group.map_id)
    if (!target) {
      target = new Map<number, AgentStat>()
      agentAcc.set(group.map_id, target)
    }
    for (const agent of group.agents) {
      if (!target!.has(agent.agent_id)) {
        target!.set(agent.agent_id, { ...agent })
      } else {
        const acc = target!.get(agent.agent_id)!
        acc.games += agent.games
        acc.a_won += agent.a_won
        acc.a_played += agent.a_played
        acc.d_won += agent.d_won
        acc.d_played += agent.d_played
        acc.agg_a_won += agent.agg_a_won
        acc.agg_a_played += agent.agg_a_played
        acc.agg_d_won += agent.agg_d_won
        acc.agg_d_played += agent.agg_d_played
      }
  }

}
  for (const group of groups) {
  let target = mapAcc.get(group.map_id)
    if (!target) {
    const { agents, ...rest } = group
    target = { ...rest, agents: [] }
      mapAcc.set(group.map_id, target)
    }
    else {
      target.total_games += group.total_games
      target.a_won += group.a_won
      target.a_played += group.a_played
      target.d_won += group.d_won
      target.d_played += group.d_played
      target.agg_a_won += group.agg_a_won
      target.agg_a_played += group.agg_a_played
      target.agg_d_won += group.agg_d_won
      target.agg_d_played += group.agg_d_played
    }
  
  }
  const result: MapGroup[] = []
  for (const [mapId, group] of mapAcc) {
    const agents = Array.from(agentAcc.get(mapId)!.values()).sort(
      (a, b) => b.games - a.games
    )
    result.push({ ...group, agents })
  }

  return result.sort((a, b) => b.total_games - a.total_games)
}
export default function PlayerStatsClient({
  player,
  seasons,
  allStats,
}: PlayerStatsClientProps) {
  const { isPolling } = usePlayerPolling(player.puuid);
  const [selectedSeasons, setSelectedSeasons] = useState<number[]>(
    seasons.length > 0 ? [seasons[0]] : []
  );
  
  const filteredStats = useMemo(
    () =>
      combinedStats(allStats.filter((group) => selectedSeasons.includes(group.season_id))),
    [allStats, selectedSeasons]
  );
// console.log("selectedSeason", selectedSeason);


// console.log(
//   filteredStats.map(g => ({
//     season: g.season_id,
//     map: g.map_name,
//   }))
// );
  return (
    <>
<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4">
  <div className="flex items-center gap-4 min-w-0">
    <h1 className="text-zinc-100 text-2xl font-bold font-mono truncate">
      {`${player.name}#${player.tag}`}
    </h1>

    {isPolling && (
      <span className="flex items-center gap-1 text-xs font-normal text-zinc-400 shrink-0 animate-pulse">
        <span className="h-2 w-2 rounded-full bg-emerald-400 " />
        updating...
      </span>
    ) || ( <span className="flex items-center gap-1 text-xs font-normal text-zinc-400 shrink-0">
      
        up-to-date
      </span>)}
  </div>

  <SeasonSelect
    options={seasons}
    selected={selectedSeasons}
    onChange={setSelectedSeasons}
  />
</div>

      <AgentMapStats mapGroups={filteredStats} />
    </>
  );
}