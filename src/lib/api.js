import { env } from "./env";

// Detects if we are on the live shiesty.me server or local
const BASE_URL = typeof window !== "undefined" ? "" : `https://shiesty.me`;

const cache = new Map();
const CACHE_TTL = 300000; // 5 minutes

/**
 * SHiESTY PROFESSIONAL RARITY SYSTEM
 */
export const GET_RARITY_COLOR = (tier) => {
  const colors = {
    1: "#B0B0B0", // Common
    2: "#31C456", // Uncommon
    3: "#1890FF", // Rare
    4: "#9C27B0", // Epic
    5: "#FADB14", // Legendary
  };
  return colors[tier] || "#FFFFFF";
};

/**
 * DATA NORMALIZATION UTILITY
 */
export const getNormalizedItem = (data) => {
  if (!data) return null;
  return data.item?.attachments?.[0] || data.item || data;
};

async function safeFetch(url, options = {}) {
  const cacheKey = url + JSON.stringify(options);
  const now = Date.now();

  if (cache.has(cacheKey)) {
    const { data, timestamp } = cache.get(cacheKey);
    if (now - timestamp < CACHE_TTL) return data;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Accept: "application/json",
      },
    });

    if (!response.ok) return null;
    const rawData = await response.json();
    return rawData?.data || rawData;
  } catch (error) {
    console.error(`[SHiESTY-API] Error:`, error.message);
    return null;
  }
}

// --- ARCTRACKER (Stats) ---
export async function fetchStats(options = null, id = null) {
  const targetUser = id || env.ARCTRACKER_USER_KEY;
  // We use the key from your env automatically
  return await safeFetch(
    `https://api.arctracker.app/v1/stats?user=${targetUser}`,
    {
      headers: { Authorization: `Bearer ${env.ARCTRACKER_APP_KEY}` },
    },
  );
}

// --- ARCDATA (The Item Database) ---
export async function fetchArdbItems() {
  return await safeFetch(`https://arcdata.mahcks.com/v1/items?full=true`);
}

export async function fetchArdbItem(id) {
  return await safeFetch(`https://arcdata.mahcks.com/v1/items/${id}`);
}

export async function fetchBlueprints() {
  return await safeFetch(`https://arcdata.mahcks.com/v1/blueprints?full=true`);
}

export async function fetchArdbEnemies() {
  return await safeFetch(`https://arcdata.mahcks.com/v1/enemies`);
}

// --- METAFORGE (World Data) ---
export async function fetchEvents() {
  return await safeFetch(
    `https://metaforge.app/api/arc-raiders/events-schedule`,
  );
}

export async function fetchArcMaps() {
  return await safeFetch(`https://metaforge.app/api/arc-raiders/maps`);
}

export async function fetchWeeklyTrials() {
  return await safeFetch(`https://metaforge.app/api/metaforge/weekly-trials`);
}

// --- SHIESTY.ME BACKEND (Your Personal Data) ---
// These call your own shiesty.me server
export async function fetchProfile() {
  return await safeFetch(`${BASE_URL}/api/profile`);
}

export async function fetchStash() {
  return await safeFetch(`${BASE_URL}/api/stash`);
}

export async function fetchHideout() {
  return await safeFetch(`${BASE_URL}/api/hideout`);
}

export async function fetchRounds() {
  return await safeFetch(`${BASE_URL}/api/rounds`);
}

export async function fetchGameData(endpoint) {
  return await safeFetch(`${BASE_URL}/api/game/${endpoint}`);
}

// --- ADDITIONAL CALL POINTS ---
export async function fetchStoreListings() {
  return await safeFetch(`${BASE_URL}/api/public-store`);
}

export async function fetchArcs() {
  return await safeFetch(`https://metaforge.app/api/arc-raiders/maps`);
}

export async function fetchArcItems() {
  return await safeFetch(`https://arcdata.mahcks.com/v1/items`);
}
