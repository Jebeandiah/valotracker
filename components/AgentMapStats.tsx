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
  benchmark,
  side,
}: {
  value: number | null
  benchmark: number | null
  side: "atk" | "def"
}) {
  const barColor = side === "atk" ? "bg-red-500" : "bg-blue-400"

  if (value === null) {
    return (
      <div className="grid grid-cols-[24px_1fr] sm:grid-cols-[34px_1fr] items-center gap-1 sm:gap-1 w-full min-w-0">
        <span className="text-zinc-600 text-xs font-bold font-mono text-left flex-shrink-0">
          —
        </span>
        <div className="w-full h-1.5 bg-zinc-900 rounded-full" />
      </div>
    )
  }

  const valueColor = value >= 50 ? "text-zinc-100" : "text-zinc-500"
  const delta = benchmark !== null ? value - benchmark : null
  const isOutperforming = delta !== null && delta >= 0

  return (
    <div className="grid grid-cols-[24px_1fr] sm:grid-cols-[34px_1fr] items-center gap-1 sm:gap-1 w-full min-w-0">
      {/* Individual win rate placed in front of its bar */}
<span
  className={`${
    value === 100 ? "text-[9px] sm:text-xs" : "text-[11px] sm:text-base"
  } font-extrabold font-mono text-left flex-shrink-0 leading-none ${valueColor}`}
>
  {value}%
</span>
      {/* Bar + benchmark info container */}
      <div className="flex flex-col gap-0.5 sm:gap-1 w-full min-w-0 relative pt-0.5 sm:pt-1.5">
        <div className="relative w-full h-1.5 sm:h-2">
          <div className="absolute inset-0 bg-zinc-800/80 rounded-full overflow-hidden">
            <div
              className={`h-full ${barColor} opacity-85`}
              style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
            />
          </div>

          {benchmark !== null && (
            <div
              className="absolute top-[-4px] z-10 w-0 h-0"
              style={{
                left: `${Math.max(0, Math.min(100, benchmark))}%`,
                transform: "translateX(-50%)",
                borderLeft: "3px solid transparent",
                borderRight: "3px solid transparent",
                borderTop: "4px solid white"
              }}
              title={`Benchmark avg: ${benchmark}%`}
            />
          )}
        </div>

        {benchmark !== null && (
          <div className="flex items-center text-[7px] sm:text-[9px] font-mono leading-none truncate">
            <span className={isOutperforming ? "text-zinc-300" : "text-zinc-500"}>
              par {benchmark}% ({isOutperforming ? "+" : ""}{delta})
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function AgentRow({ agent }: { agent: AgentStat }) {
  const agentName = ID_TO_AGENT[agent.agent_id] || "Unknown"
  const atkValue = winRate(agent.a_won, agent.a_played)
  const defValue = winRate(agent.d_won, agent.d_played)
  const atkBenchmark = winRate(agent.agg_a_won, agent.agg_a_played)
  const defBenchmark = winRate(agent.agg_d_won, agent.agg_d_played)
  const totalGames = agent.games

  return (
    <div className="grid grid-cols-[100px_1fr_20px_1fr] sm:grid-cols-[140px_1fr_28px_1fr] items-center gap-1 sm:gap-2 pl-1.5 sm:pl-4 pr-1.5 sm:pr-4 py-0.5 sm:py-1 hover:bg-zinc-900/30 rounded border border-transparent hover:border-zinc-800/30 transition-colors">
      <div className="relative h-5 flex items-center text-xs font-medium text-zinc-400 min-w-0">
        <div className="absolute left-[10px] sm:left-[18px] flex items-baseline gap-1 truncate border-l border-zinc-800 pl-1.5 sm:pl-2 pr-1 w-[calc(100%-10px)] sm:w-[calc(100%-20px)]">
          <span className="truncate text-[11px] sm:text-xs">{agentName}</span>
          <span className="text-[9px] sm:text-[10px] text-zinc-600 font-normal flex-shrink-0">({totalGames})</span>
        </div>
      </div>

      <div className="min-w-0 w-full">
        <WinRateCell value={atkValue} benchmark={atkBenchmark} side="atk" />
      </div>

      {/* Spacer column — keeps atk/def bars equal width while adding extra separation */}
      <div aria-hidden="true" />

      <div className="min-w-0 w-full">
        <WinRateCell value={defValue} benchmark={defBenchmark} side="def" />
      </div>
    </div>
  )
}

function MapGroupSection({ group }: { group: MapGroup }) {
  const [isOpen, setIsOpen] = useState(false)
  const atkValue = winRate(group.a_won, group.a_played)
  const defValue = winRate(group.d_won, group.d_played)
  const atkBenchmark = winRate(group.agg_a_won, group.agg_a_played)
  const defBenchmark = winRate(group.agg_d_won, group.agg_d_played)
  const totalGames = group.total_games

  return (
    <div className="border border-zinc-800/60 rounded-lg bg-zinc-900/10 overflow-hidden shadow-sm">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="grid grid-cols-[100px_1fr_20px_1fr] sm:grid-cols-[140px_1fr_28px_1fr] items-center gap-1 sm:gap-2 pl-1.5 sm:pl-4 pr-1.5 sm:pr-4 py-1.5 sm:py-2 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center min-w-0 relative h-full">
          <span
            className={`text-zinc-500 text-[9px] w-2.5 sm:w-3 transition-transform duration-200 flex-shrink-0 ${
              isOpen ? "rotate-90" : ""
            }`}
          >
            ▶
          </span>
          <div className="flex items-baseline gap-1 sm:gap-1.5 min-w-0 truncate ml-1 pr-1">
            <span className="text-[11px] sm:text-sm font-bold text-zinc-200 truncate">{group.map_name}</span>
            <span className="text-[9px] sm:text-[10px] text-zinc-500 font-medium flex-shrink-0">({totalGames})</span>
          </div>
        </div>

        <div className="min-w-0 w-full">
          <WinRateCell value={atkValue} benchmark={atkBenchmark} side="atk" />
        </div>

        {/* Spacer column — keeps atk/def bars equal width while adding extra separation */}
        <div aria-hidden="true" />

        <div className="min-w-0 w-full">
          <WinRateCell value={defValue} benchmark={defBenchmark} side="def" />
        </div>
      </div>

      {isOpen && (
        <div className="bg-zinc-950/40 border-t border-zinc-900 py-1.5 space-y-0.5">
          {group.agents.length === 0 ? (
            <p className="text-zinc-600 text-[11px] px-6 py-2 italic">
              No detailed agent records logged.
            </p>
          ) : (
            group.agents.map((agent) => <AgentRow key={agent.agent_id} agent={agent} />)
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
      <div className="border-b border-zinc-800 pb-4 mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-zinc-100 text-base sm:text-lg font-semibold tracking-tight">
            Map &amp; Agent WR Breakdown
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-[100px_1fr_20px_1fr] sm:grid-cols-[140px_1fr_28px_1fr] items-center gap-1 sm:gap-2 text-zinc-500 text-[9px] sm:text-[10px] uppercase tracking-wider pl-1.5 sm:pl-4 pr-1.5 sm:pr-4 mb-1 font-bold">
        <div className="pl-0">Map / Agent</div>
        <div className="text-left">Atk Win Rate</div>
        <div aria-hidden="true" />
        <div className="text-left">Def Win Rate</div>
      </div>

      <div className="space-y-2">
        {mapGroups.map((group) => (
          <MapGroupSection key={group.map_name} group={group} />
        ))}
      </div>
    </div>
  )
}