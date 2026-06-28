"use client"

import { useState } from "react"
import { ID_TO_AGENT } from "@/lib/valorantmappings"
import type { MapGroup, AgentStat } from "../app/player/[name]/[tag]/page" // Adjust this import path to match your file structure
import SeasonSelect from "./SeasonSelect"

function winRate(won: number, played: number) {
  if (played === 0) return null
  return Math.round((won / played) * 100)
}

function WinRateCell({
  value,
  side,
}: {
  value: number | null
  side: "atk" | "def"
}) {
  if (value === null) {
    return <span className="text-zinc-600 text-xs font-mono">—</span>
  }

  const barColor = side === "atk" ? "bg-red-500" : "bg-blue-400"
  const valueColor = value >= 50 ? "text-zinc-100" : "text-zinc-500"

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="w-20 h-1 bg-zinc-800 rounded-full overflow-hidden flex-shrink-0">
        <div
          className={`h-full rounded-full ${barColor} opacity-75`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      <span className={`text-xs font-mono w-8 text-right ${valueColor}`}>
        {value}%
      </span>
    </div>
  )
}

function AgentRow({ agent }: { agent: AgentStat }) {
  const atkRate = winRate(agent.atk_rounds_won, agent.atk_rounds_played)
  const defRate = winRate(agent.def_rounds_won, agent.def_rounds_played)
  const agentName = ID_TO_AGENT[agent.agent_id] ?? `Agent ${agent.agent_id}`

  return (
    <div
      className="grid items-center px-4 py-2 bg-zinc-900/50 hover:bg-zinc-800/40 min-w-0 border-b border-zinc-800/30 last:border-none"
      style={{
        gridTemplateColumns: "140px minmax(120px,1fr) minmax(120px,1fr) 60px",
      }}
    >
      <span className="text-zinc-400 text-xs truncate pl-2">
        {agentName}
      </span>
      <WinRateCell value={atkRate} side="atk" />
      <WinRateCell value={defRate} side="def" />
      <span className="text-zinc-500 text-xs font-mono text-right">
        {agent.games}g
      </span>
    </div>
  )
}

function MapSection({ mapGroup }: { mapGroup: MapGroup }) {
  const [open, setOpen] = useState(false)

  const mapAtkRate = winRate(mapGroup.atk_rounds_won, mapGroup.atk_rounds_played)
  const mapDefRate = winRate(mapGroup.def_rounds_won, mapGroup.def_rounds_played)

  // Sort nested agents by games played descending
  const sortedAgents = [...mapGroup.agents].sort((a, b) => b.games - a.games)

  return (
    <div className="border border-zinc-800 rounded overflow-hidden bg-zinc-900">
      {/* Top Level Map Row (Clickable) */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full grid items-center px-4 py-3 bg-zinc-900 hover:bg-zinc-800/80 text-left transition-colors"
        style={{
          gridTemplateColumns: "140px minmax(120px,1fr) minmax(120px,1fr) 60px",
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="text-zinc-500 text-[10px] transition-transform duration-150 inline-block w-3"
            style={{ transform: open ? "rotate(180deg)" : "rotate(90deg)" }}
          >
            ▲
          </span>
          <span className="text-zinc-100 text-sm font-semibold uppercase tracking-wider truncate">
            {mapGroup.map_name}
          </span>
        </div>

        <WinRateCell value={mapAtkRate} side="atk" />
        <WinRateCell value={mapDefRate} side="def" />

        <span className="text-zinc-300 text-xs font-mono text-right font-medium">
          {mapGroup.total_games}g
        </span>
      </button>

      {/* Expandable Agent Breakdown Detail */}
      {open && (
        <div className="border-t border-zinc-800 bg-zinc-950/40">
          <div
            className="grid text-zinc-600 text-[10px] uppercase tracking-widest px-4 pt-3 pb-1.5 font-bold"
            style={{
              gridTemplateColumns: "140px minmax(120px,1fr) minmax(120px,1fr) 60px",
            }}
          >
            <span className="pl-2">Played Agent</span>
            <span>Atk WR</span>
            <span>Def WR</span>
            <span className="text-right">Games</span>
          </div>

          <div className="pb-1">
            {sortedAgents.map((agent) => (
              <AgentRow key={agent.agent_id} agent={agent} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AgentMapStats({ mapGroups }: { mapGroups: MapGroup[] }) {
  if (mapGroups.length === 0) {
    return (
      <p className="text-zinc-600 text-sm font-mono">
        No matches found — check back after syncing.
      </p>
    )
  }

  return (
    <div className="space-y-3 font-mono">
      <div className="border-b border-zinc-800 pb-4 mb-6">
        <p className="text-zinc-600 text-xs uppercase tracking-widest mb-1">
          Performance
        </p>
       <div className="flex items-center justify-between">
  <h2 className="text-zinc-100 text-lg font-semibold">
    Map Stats &amp; Agent Breakdown
  </h2>

</div>
      </div>

      {/* Grid Headers for the Map view layout alignment */}
      <div
        className="grid text-zinc-500 text-[10px] uppercase tracking-widest px-4 mb-1 font-bold"
        style={{
          gridTemplateColumns: "140px minmax(120px,1fr) minmax(120px,1fr) 60px",
        }}
      >
        <span className="pl-5">Map</span>
        <span>Attack WR</span>
        <span>Defense WR</span>
        <span className="text-right">Total</span>
      </div>

      <div className="space-y-2.5">
        {mapGroups.map((group) => (
          <MapSection key={group.map_id} mapGroup={group} />
        ))}
      </div>
    </div>
  )
}