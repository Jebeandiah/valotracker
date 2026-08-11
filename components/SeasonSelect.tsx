"use client";

import { useEffect, useRef, useState } from "react";
import { ID_TO_SEASON } from "@/lib/valorantmappings";

interface SeasonSelectProps {
  options: number[];
  selected: number[];
  onChange: (value: number[]) => void;
}

export default function SeasonSelect({
  options,
  selected,
  onChange,
}: SeasonSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleOption(option: number) {
    if (selected.includes(option)) {
      // Never allow deselecting down to zero seasons
      if (selected.length === 1) return;
      onChange(selected.filter((s) => s !== option));
    } else {
      onChange([...selected, option]);
    }
  }

  const label =
    selected.length === options.length
      ? "All Seasons"
      : selected.length === 1
      ? ID_TO_SEASON(selected[0])
      : selected.length === 0
      ? "Select seasons"
      : `${selected.length} seasons selected`;

  return (
    <div ref={containerRef} className="relative w-fit font-mono">
      {/* Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded text-zinc-100 hover:bg-zinc-800 transition-colors"
      >
        <span className="truncate">{label}</span>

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
        <div className="absolute right-0 mt-1 w-56 bg-zinc-900 border border-zinc-800 rounded shadow-lg z-50">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-500">
            <button
              type="button"
              onClick={() => onChange(options)}
              className="hover:text-zinc-200 transition-colors"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() => onChange([options[0]])}
              className="hover:text-zinc-200 transition-colors"
            >
              Reset
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => {
              const isSelected = selected.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleOption(option)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-zinc-800 transition-colors ${
                    isSelected ? "text-zinc-100" : "text-zinc-400"
                  }`}
                >
                  <span
                    className={`flex items-center justify-center w-3.5 h-3.5 rounded-sm border flex-shrink-0 ${
                      isSelected
                        ? "bg-zinc-100 border-zinc-100"
                        : "border-zinc-600"
                    }`}
                  >
                    {isSelected && (
                      <span className="text-zinc-950 text-[9px] leading-none">
                        ✓
                      </span>
                    )}
                  </span>
                  <span className="truncate">{ID_TO_SEASON(option)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
