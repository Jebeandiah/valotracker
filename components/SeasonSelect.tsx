"use client";

import { useState } from "react";
import { ID_TO_SEASON } from "@/lib/valorantmappings";

interface SeasonSelectProps {
  options: number[];
  selected: number;
  onChange: (value: number) => void;
}

export default function SeasonSelect({
  options,
  selected,
  onChange
}: SeasonSelectProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative w-fit font-mono">
      {/* Button */}
      <button
  type="button"
  onClick={() => setOpen((o) => !o)}
  className="w-full flex items-center justify-between px-3 py-2 bg-zinc-900 border border-zinc-800 rounded text-zinc-100 hover:bg-zinc-800 transition-colors"
>
  <span className="truncate">{ID_TO_SEASON(selected)}</span>

  <span
    className={`text-zinc-500 text-xs transition-transform ${
      open ? "rotate-180" : ""
    }`}
  >
    ▼
  </span>
</button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-1 w-full bg-zinc-900 border border-zinc-800 rounded shadow-lg z-50">
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-zinc-800 transition-colors ${
                  selected === option
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400"
                }`}
              >
                {ID_TO_SEASON(option)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}