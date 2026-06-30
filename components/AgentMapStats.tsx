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
  if (value === null) {
    return <span className="text-zinc-600 text-xs font-mono w-full block">—</span>
  }

  const barColor = side === "atk" ? "bg-red-500" : "bg-blue-400"
  const valueColor = value >= 50 ? "text-zinc-100" : "text-zinc-500"

  return (
    <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 w-full">
      {/* Visual Tracking Bar - fluid layouts across mobile form factors */}
      <div className="w-8 xs:w-12 sm:w-20 h-1 bg-zinc-800/80 rounded-full overflow-hidden flex-shrink-0">
        <div
          className={`h-full rounded-full ${barColor} opacity-85`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      
      {/* Precise Percentage */}
      <span className={`text-xs sm:text-sm font-bold font-mono ${valueColor} flex-shrink-0`}>
        {value}%
      </span>
    </div>
  )
}

function AgentRow({ agent }: { agent: AgentStat }) {
  const agentName = ID_TO_AGENT[agent.agent_id] || "Unknown"
  const atkValue = winRate(agent.atk_rounds_won, agent.atk_rounds_played)
  const defValue = winRate(agent.def_rounds_won, agent.def_rounds_played)

  return (
    <div className="flex items-center px-2 sm:px-4 py-1.5 hover:bg-zinc-900/30 rounded border border-transparent hover:border-zinc-800/30 transition-colors gap-2 sm:gap-4">
      {/* Fixed-width label area matching map row spacing constraints */}
      <div className="w-[120px] sm:w-[160px] flex-shrink-0 text-xs font-medium text-zinc-400 truncate pl-4 sm:pl-5 border-l border-zinc-800">
        {agentName}
      </div>

      {/* Symmetric, isolated metrics grid layout */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 w-full min-w-0">
        <div className="min-w-0">
          <WinRateCell value={atkValue} side="atk" />
        </div>
        <div className="min-w-0">
          <WinRateCell value={defValue} side="def" />
        </div>
      </div>
    </div>
  )
}

function MapGroupSection({ group }: { group: MapGroup }) {
  const [isOpen, setIsOpen] = useState(false)
  const atkValue = winRate(group.atk_rounds_won, group.atk_rounds_played)
  const defValue = winRate(group.def_rounds_won, group.def_rounds_played)

  return (
    <div className="border border-zinc-800/60 rounded-lg bg-zinc-900/10 overflow-hidden shadow-sm">
      {/* Map Row Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center px-2 sm:px-4 py-3 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors cursor-pointer select-none gap-2 sm:gap-4"
      >
        {/* Fixed-width label area with toggle arrow */}
        <div className="w-[120px] sm:w-[160px] flex-shrink-0 flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span
            className={`text-zinc-500 text-[9px] w-3 transition-transform duration-200 flex-shrink-0 ${
              isOpen ? "rotate-90" : ""
            }`}
          >
            ▶
          </span>
          <span className="text-xs sm:text-sm font-bold text-zinc-200 truncate">
            {group.map_name}
          </span>
        </div>

        {/* Symmetric metrics grid matching layout */}
        <div className="grid grid-cols-2 gap-2 sm:gap-4 w-full min-w-0">
          <div className="min-w-0">
            <WinRateCell value={atkValue} side="atk" />
          </div>
          <div className="min-w-0">
            <WinRateCell value={defValue} side="def" />
          </div>
        </div>
      </div>

      {/* Accordion Nested Agent Breakdown */}
      {isOpen && (
        <div className="bg-zinc-950/40 border-t border-zinc-900 px-1 sm:px-2 py-2">
          {group.agents.length === 0 ? (
            <p className="text-zinc-600 text-[11px] px-4 py-2 italic">
              No detailed agent records logged.
            </p>
          ) : (
            <div className="space-y-0.5">
              {group.agents.map((agent) => (
                <AgentRow key={agent.agent_id} agent={agent} />
              ))}
            </div>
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
        <p className="text-zinc-600 text-[10px] uppercase tracking-widest font-bold mb-1">
          Performance Matrix
        </p>
        <div className="flex items-center justify-between">
          <h2 className="text-zinc-100 text-base sm:text-lg font-semibold tracking-tight">
            Map Stats &amp; Agent Breakdown
          </h2>
        </div>
      </div>

      {/* Global Table Header Row styled identically */}
      <div className="flex items-center text-zinc-500 text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-4 mb-1 font-bold gap-2 sm:gap-4">
        <div className="w-[120px] sm:w-[160px] flex-shrink-0 pl-5">Map / Agent</div>
        <div className="grid grid-cols-2 gap-2 sm:gap-4 w-full min-w-0">
          <div>Atk Win Rate</div>
          <div>Def Win Rate</div>
        </div>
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