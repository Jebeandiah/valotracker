"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { invalidatePlayerCache } from './statscache'

export function usePlayerPolling(
  puuid: string,
  initialNewMatchesCount: number
) {
  const router = useRouter();
  const lastCount = useRef(initialNewMatchesCount);
  const isFirstRef = useRef(true); 

  useEffect(() => {
    // SSR Guard: Ensure this only triggers in the client browser environment
    if (typeof window === "undefined") return;

    let stopped = false;
    let interval: NodeJS.Timeout;

    async function poll() {
      if (stopped) return;

      try {
        const res = await fetch(
          `/api/player-status?puuid=${puuid}&isFirstPoll=${isFirstRef.current}`,
          {
            cache: "no-store",
          }
        );

        // Flip flag after the first request executes
        isFirstRef.current = false;

        const data = await res.json();

        if (data.newMatchesCount !== lastCount.current) {
          lastCount.current = data.newMatchesCount;

          if (data.isUpdating) {
            invalidatePlayerCache(puuid);
          }
          router.refresh();
        }

        // Stop polling completely once the server signals updates are finished.
        if (!data.isUpdating) {
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }

    // Run safely immediately on mount
    poll();
    
    interval = setInterval(poll, 5000);

    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [puuid, router]);
}