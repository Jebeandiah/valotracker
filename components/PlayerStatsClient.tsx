"use client";

import { useMemo, useState } from "react";
import SeasonSelect from "./SeasonSelect";
import AgentMapStats from "./AgentMapStats";
import type { MapGroup } from "../app/player/[name]/[tag]/page";

interface PlayerStatsClientProps {
  playerName: string;
  seasons: number[];
  allStats: MapGroup[];
}

export default function PlayerStatsClient({
  playerName,
  seasons,
  allStats,
}: PlayerStatsClientProps) {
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
console.log("selectedSeason", selectedSeason);

console.log(
  filteredStats.map(g => ({
    season: g.season_id,
    map: g.map_name,
  }))
);
  return (
    <>
      <h1 className="flex items-center justify-between text-zinc-100 text-2xl font-bold font-mono mb-8">
        {playerName}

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