import React, { createContext, useContext, useState, useEffect } from "react";
import { fetchStats, fetchStash } from "../lib/api.js"; // Ensure .js extension for resolution

interface PlayerContextData {
  isLoading: boolean;
  raiderDollars: number;
  stashValue: number;
  maxYield: number;
  demonStreak: number;
  stashItems: any[];
  stats: any;
  refresh: () => Promise<void>; // Update to Promise since it's async
}

const PlayerContext = createContext<PlayerContextData | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  // Initialize with full structure to avoid "Partial" property access errors
  const [data, setData] = useState<PlayerContextData>({
    isLoading: true,
    raiderDollars: 0,
    stashValue: 0,
    maxYield: 0,
    demonStreak: 0,
    stashItems: [],
    stats: null,
    refresh: async () => {}, // Placeholder
  });

  const loadData = async () => {
    try {
      console.log("[PlayerContext] Syncing live operative data...");
      const [res, stashRes] = await Promise.all([
        fetchStats(),
        fetchStash().catch(() => ({ items: [] })),
      ]);

      if (res && !res.error) {
        // Map the real ArcTracker fields to your state
        // ArcTracker usually returns total_profit, survival_rate, etc.
        const rd = res.total_profit || 0;
        const maxYield = res.max_extraction || 0;
        const ds = res.demon_streak || 0;
        const sv = res.stash_value || 0;

        setData((prev) => ({
          ...prev,
          isLoading: false,
          raiderDollars: rd,
          stashValue: sv,
          maxYield,
          demonStreak: ds,
          stashItems: stashRes?.items || [],
          stats: res,
        }));
      } else {
        setData((prev) => ({
          ...prev,
          isLoading: false,
          stashItems: stashRes?.items || [],
        }));
      }
    } catch (err) {
      console.error("[SHiESTY-CONTEXT] Sync Error:", err);
      setData((prev) => ({ ...prev, isLoading: false }));
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PlayerContext.Provider value={{ ...data, refresh: loadData }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer must be used within PlayerProvider");
  return context;
}
