/**
 * Legendary and Rare Item Registry
 * Sync: Flashpoint v1.22/1.24
 */

export interface Item {
  id: string;
  name: string;
  value: number;
  type: string;
  rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Exotic";
  description?: string;
  recipe?: string[];
  upgradesFrom?: string;
}

let ITEMS_CACHE: Item[] = [];

export async function loadItems() {
  if (ITEMS_CACHE.length > 0) return ITEMS_CACHE;

  try {
    const rawData = await (
      await import("../services/raidTheoryData")
    ).getAllRaidTheoryData();
    ITEMS_CACHE = rawData?.items || []; // Normalize handles structure
    return ITEMS_CACHE;
  } catch (error) {
    console.warn("[Items] RaidTheory load failed, using fallback:", error);
    // Fallback to static
    ITEMS_CACHE = [
      {
        id: "dolabra",
        name: "Dolabra",
        value: 27500,
        type: "Melee/Special",
        rarity: "Legendary",
        description:
          "Heavy industrial harvester modified for high-tier machine disassembly.",
      },
      // ... add minimal fallback
    ];
    return ITEMS_CACHE;
  }
}

export { ITEMS_CACHE as ITEMS };

export const getRarityColor = (rarity: Item["rarity"]) => {
  switch (rarity) {
    case "Common":
      return "#ffffff";
    case "Uncommon":
      return "#4CAF50";
    case "Rare":
      return "#0070dd";
    case "Epic":
      return "#a020f0";
    case "Legendary":
      return "#FF9800";
    case "Exotic":
      return "#ffd700";
    default:
      return "#ffffff";
  }
};
