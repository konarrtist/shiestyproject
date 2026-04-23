import axios from "axios";
import {
  fetchGitHubData,
  fetchRaidTheoryItems,
  fetchWeaponMods,
  fetchAllSyncData,
} from "./gitHubDataSync";

const CACHE = new Map();

export async function getRaidTheoryData(endpoint: string, useRaw = false) {
  const cacheKey = `raidtheory_${endpoint}`;
  if (CACHE.has(cacheKey)) return CACHE.get(cacheKey);

  // Direct GitHub fallback (repo 404s, server HTML - use Mahcks arcData as live)
  const data = await fetchGitHubData(endpoint);
  if (!useRaw && (endpoint.includes("items") || endpoint.includes("mods"))) {
    return normalizeRaidTheoryData(data);
  }
  CACHE.set(cacheKey, data);
  return data;
}

export async function getAllRaidTheoryData() {
  return await fetchAllSyncData();
}

function normalizeRaidTheoryData(rawData: any) {
  if (!rawData) return [];
  // Adapt RaidTheory JSON structure to Item interface
  // Placeholder - adjust based on actual JSON schema (id, name, rarity, etc.)
  if (Array.isArray(rawData)) {
    return rawData.map((item) => ({
      id: item.id || item.ItemID || `rt_${Math.random().toString(36).slice(2)}`,
      name: item.name || item.Name || "Unknown Item",
      value: item.value || item.Value || 0,
      type: item.type || item.Type || item.Category || "Item",
      rarity: item.rarity || item.Rarity || "Common",
      description: item.description || item.Description,
    }));
  }
  return rawData;
}

// Clear cache every 30min
setInterval(() => CACHE.clear(), 30 * 60 * 1000);
