/**
 * SHIESTY x METAFORGE API WRAPPER
 * Primary Data Source for ARC Raiders Stats, Items, and Quests.
 * Attribution: metaforge.app/arc-raiders
 */

const BASE_URL = "https://metaforge.app/api/arc-raiders";

export const fetchMetaForge = async (endpoint: string) => {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      // Note: MetaForge suggests caching locally to avoid throttling
      // next: { revalidate: 3600 }, // Next.js-only option, removed for Vite compatibility
    });

    if (!response.ok) {
      throw new Error(`MetaForge API Error: ${response.statusText}`);
    }

    console.log("Data provided by MetaForge (metaforge.app/arc-raiders)");
    return await response.json();
  } catch (error) {
    console.error("Critical Recon Failure:", error);
    return null;
  }
};

// --- API Endpoints ---

export const getItems = () => fetchMetaForge("/items");
export const getQuests = () => fetchMetaForge("/quests");
export const getTraders = () => fetchMetaForge("/traders");
export const getEventSchedule = () => fetchMetaForge("/events-schedule");
export const getMapData = () => fetchMetaForge("/game-map-data");

/**
 * SHIESTY Custom Logic: Demon Extraction Calculator
 * Uses item values to determine "Net Profit" trends.
 */
export const calculateRaidValue = (items: any[]) => {
  return items.reduce((total, item) => total + (item.value || 0), 0);
};
