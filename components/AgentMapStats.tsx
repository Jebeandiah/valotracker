"use client"

import { useState } from "react"
import { ID_TO_AGENT } from "@/lib/valorantmappings"
import type { MapGroup, AgentStat } from "@/lib/playerstats/statscache"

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
  const barColor = side === "atk" ? "bg-red-500" : "bg-blue-400"
  
  if (value === null) {
    return (
      <div className="flex items-center gap-2 sm:gap-3 w-full min-w-0">
        {/* Empty placeholder track bar to preserve structural space constraints */}
        <div className="w-8 xs:w-12 sm:w-20 h-1 bg-zinc-900 rounded-full flex-shrink-0" />
        {/* Strictly bound text width constraints */}
        <span className="text-zinc-600 text-xs sm:text-sm font-bold font-mono w-9 sm:w-11 text-right flex-shrink-0">
          —
        </span>
      </div>
    )
  }

  const valueColor = value >= 50 ? "text-zinc-100" : "text-zinc-500"

  return (
    <div className="flex items-center gap-2 sm:gap-3 w-full min-w-0">
      {/* Sized structural track bar */}
      <div className="w-8 xs:w-12 sm:w-20 h-1 bg-zinc-800/80 rounded-full overflow-hidden flex-shrink-0">
        <div
          className={`h-full rounded-full ${barColor} opacity-85`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      
      {/* Precise percentage bound to a hardcoded layout width */}
      <span className={`text-xs sm:text-sm font-bold font-mono ${valueColor} w-9 sm:w-11 text-right flex-shrink-0`}>
        {value}%
      </span>
    </div>
  )
}

function AgentRow({ agent }: { agent: AgentStat }) {
  const agentName = ID_TO_AGENT[agent.agent_id] || "Unknown"
  const atkValue = winRate(agent.atk_rounds_won, agent.atk_rounds_played)
  const defValue = winRate(agent.def_rounds_won, agent.def_rounds_played)
  const totalGames = agent.games

  return (
    <div className="grid grid-cols-[140px_1fr_1fr] sm:grid-cols-[180px_1fr_1fr] items-center px-2 sm:px-4 py-1.5 hover:bg-zinc-900/30 rounded border border-transparent hover:border-zinc-800/30 transition-colors gap-2 sm:gap-4">
      {/* Column 1: Labels */}
      <div className="relative h-5 flex items-center text-xs font-medium text-zinc-400 min-w-0">
        <div className="absolute left-[18px] flex items-baseline gap-1.5 truncate border-l border-zinc-800 pl-2 pr-1 w-[calc(100%-20px)]">
          <span className="truncate">{agentName}</span>
          <span className="text-[10px] text-zinc-600 font-normal flex-shrink-0">({totalGames})</span>
        </div>
      </div>

      {/* Column 2: Attack Win Rate */}
      <div className="min-w-0 w-full">
        <WinRateCell value={atkValue} side="atk" />
      </div>

      {/* Column 3: Defense Win Rate */}
      <div className="min-w-0 w-full">
        <WinRateCell value={defValue} side="def" />
      </div>
    </div>
  )
}

function MapGroupSection({ group }: { group: MapGroup }) {
  const [isOpen, setIsOpen] = useState(false)
  const atkValue = winRate(group.atk_rounds_won, group.atk_rounds_played)
  const defValue = winRate(group.def_rounds_won, group.def_rounds_played)
  const totalGames = group.total_games

  return (
    <div className="border border-zinc-800/60 rounded-lg bg-zinc-900/10 overflow-hidden shadow-sm">
      {/* Map Row Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="grid grid-cols-[140px_1fr_1fr] sm:grid-cols-[180px_1fr_1fr] items-center px-2 sm:px-4 py-3 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors cursor-pointer select-none gap-2 sm:gap-4"
      >
        {/* Column 1: Labels */}
        <div className="flex items-center min-w-0 relative h-full">
          <span
            className={`text-zinc-500 text-[9px] w-3 transition-transform duration-200 flex-shrink-0 ${
              isOpen ? "rotate-90" : ""
            }`}
          >
            ▶
          </span>
          <div className="flex items-baseline gap-1.5 min-w-0 truncate ml-1.5 pr-1">
            <span className="text-xs sm:text-sm font-bold text-zinc-200 truncate">{group.map_name}</span>
            <span className="text-[10px] text-zinc-500 font-medium flex-shrink-0">({totalGames})</span>
          </div>
        </div>

        {/* Column 2: Attack Win Rate */}
        <div className="min-w-0 w-full">
          <WinRateCell value={atkValue} side="atk" />
        </div>

        {/* Column 3: Defense Win Rate */}
        <div className="min-w-0 w-full">
          <WinRateCell value={defValue} side="def" />
        </div>
      </div>

      {/* Accordion Nested Agents List */}
      {isOpen && (
        <div className="bg-zinc-950/40 border-t border-zinc-900 py-1.5 space-y-0.5">
          {group.agents.length === 0 ? (
            <p className="text-zinc-600 text-[11px] px-6 py-2 italic">
              No detailed agent records logged.
            </p>
          ) : (
            group.agents.map((agent) => (
              <AgentRow key={agent.agent_id} agent={agent} />
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default function AgentMapStats({ mapGroups }: { mapGroups: MapGroup[] }) {
  if (mapGroups.length === 0) {
    return (
      <p className="text-zinc-600 text-sm font-mono bg-zinc-900/20 border border-zinc-800/40 rounded px-4 py-3 italic">
        No matches found — check back after syncing.
      </p>
    )
  }

  return (
    <div className="space-y-4 font-mono select-none">
      {/* Title block */}
      <div className="border-b border-zinc-800 pb-4 mb-4">
        {/* <p className="text-zinc-600 text-[10px] uppercase tracking-widest font-bold mb-1">
          Performance Matrix
        </p> */}
        <div className="flex items-center justify-between">
          <h2 className="text-zinc-100 text-base sm:text-lg font-semibold tracking-tight">
            Map &amp; Agent WR Breakdown
          </h2>
        </div>
      </div>

      {/* Global Table Header Row */}
      <div className="grid grid-cols-[140px_1fr_1fr] sm:grid-cols-[180px_1fr_1fr] items-center text-zinc-500 text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-4 mb-1 font-bold gap-2 sm:gap-4">
        <div className="pl-[18px]">Map / Agent (Games)</div>
        {/* We use a right-padding offset of pr-9/pr-11 to align headers precisely over text rows */}
        <div className="pr-9 sm:pr-11 text-left">Atk Win Rate</div>
        <div className="pr-9 sm:pr-11 text-left">Def Win Rate</div>
      </div>

      {/* Dynamic Accordion list */}
      <div className="space-y-2">
        {mapGroups.map((group) => (
          <MapGroupSection key={group.map_name} group={group} />
        ))}
      </div>
    </div>
  )
}