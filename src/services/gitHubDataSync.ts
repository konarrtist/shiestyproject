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
    items: await fetchGitHubData("items/all_items.json"),
    hideout: await fetchGitHubData("hideout/hideout_modules.json"),
    traders: await fetchGitHubData("traders/traders.json"),
    quests: await fetchGitHubData("quests/quests.json"),
  };
}

export async function fetchRaidTheoryItems() {
  return await fetchGitHubData("items/all_items.json");
}

export async function fetchWeaponMods() {
  // weapon_mods.json no longer exists in the restructured repo.
  // Weapon mod data is now inside individual item files or via arcdata.mahcks.com
  return {};
}
