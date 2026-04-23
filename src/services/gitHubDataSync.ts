import axios from "axios";

const GITHUB_BASE =
  "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main";

export async function fetchGitHubData(path: string) {
  try {
    const response = await axios.get(`${GITHUB_BASE}/${path}`);
    return response.data;
  } catch (e) {
    console.error(`[GitHubSync] Failed to fetch ${path}`, e);
    return null;
  }
}

export async function fetchAllSyncData() {
  return {
    trades: await fetchGitHubData("trades.json"),
    bots: await fetchGitHubData("bots.json"),
    items: await fetchGitHubData("data/items.json"),
    weaponMods: await fetchGitHubData("data/weapon_mods.json"),
  };
}

export async function fetchRaidTheoryItems() {
  return await fetchGitHubData("data/items.json");
}

export async function fetchWeaponMods() {
  return (await fetchGitHubData("data/weapon_mods.json")) || {};
}
