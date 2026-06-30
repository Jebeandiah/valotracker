"use client";

import { useMemo, useState } from "react";
import SeasonSelect from "./SeasonSelect";
import AgentMapStats from "./AgentMapStats";
import type { MapGroup } from "@/lib/playerstats/statscache";
import {usePlayerPolling} from "@/lib/playerstats/playerpolling"
import { tryUpdatePlayer } from "@/lib/db/playeractions";

interface PlayerStatsClientProps {
  player: any;
  seasons: number[];
  allStats: MapGroup[];
}

export default function PlayerStatsClient({
  player,
  seasons,
  allStats,
}: PlayerStatsClientProps) {
  usePlayerPolling(player.puuid, player.new_matches_count);
  const [selectedSeason, setSelectedSeason] = useState<number>(
    seasons[0]
  );
  
  const filteredStats = useMemo(
    () =>
      allStats.filter(
        (group) => group.season_id === selectedSeason
      ),
    [allStats, selectedSeason]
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
      <h1 className="flex items-center justify-between text-zinc-100 text-2xl font-bold font-mono mb-8">
        {`${player.name}#${player.tag}`}

        <SeasonSelect
          options={seasons}
          selected={selectedSeason}
          onChange={setSelectedSeason}
        />
      </h1>

      <AgentMapStats mapGroups={filteredStats} />
    </>
  );
}