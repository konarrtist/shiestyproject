import axios from 'axios';

const ARDB_BASE = 'https://ardb.app/api';

export async function fetchMasterItems() {
  try {
    const res = await axios.get(`https://raw.githubusercontent.com/Teyk0o/ARDB/main/data/items.json`);
    return res.data;
  } catch (e) {
    console.error("[ARDBSync] Failed to fetch master items", e);
    return [];
  }
}

export async function fetchExpeditionProgress() {
  try {
    const res = await axios.get(`${ARDB_BASE}/v1/expedition/progress`);
    if (res.data) return res.data;
  } catch (e) {
    console.error("[ARDBSync] Failed to fetch expedition progress, mapping to static fallback", e);
  }
  
  // Flashpoint v1.22/1.24 explicitly required Expedition 2 logic
  return {
    season: 2,
    stages: [
      { id: 1, name: 'Foundation', req: '150x Metal, 200x Plastic, 15x Steel Springs', reward: '75k Coins' },
      { id: 2, name: 'Core Systems', req: '35x Durable Cloth, 25x Wires, 4x Cooling Coils', reward: '125k Coins, Canto I BP' },
      { id: 3, name: 'Framework', req: '30x Battery, 10x Shredder Gyros, 1x Exodus Module', reward: '250k Coins, 12x Stash Slots' },
      { id: 4, name: 'Outfitting', req: '5x Freq. Modulators, 10x ARC Synth Resin, 5x Adv. Electronics', reward: '400k Coins, Canto IV BP' },
      { id: 5, name: 'Final Load', req: '3x Matriarch Reactor, 2x Vaporizer Regulator, 1x Exodus Module', reward: '300k Coins, Dolabra Blueprint' }
    ]
  };
}

export enum ExpeditionStages {
  PREPARATION = 'preparation',
  INFILTRATION = 'infiltration',
  EXTRACTION = 'extraction',
  ANALYSIS = 'analysis'
}

export async function fetchPatchData() {
  try {
    const res = await axios.get(`${ARDB_BASE}/v1/patch-notes`);
    return res.data;
  } catch (e) {
    console.error("[ARDBSync] Failed to fetch patch data", e);
    return null;
  }
}
