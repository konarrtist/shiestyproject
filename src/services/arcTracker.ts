import axios from 'axios';
import { env } from '../lib/env';
import { xboxToken } from '../lib/env';
import { fetchXboxInventory } from './xboxService';

export async function fetchArcTracker(endpoint: string, query = '', userKey: string, version: 'v1' | 'v2' = 'v2') {
  const appKey = env.ARCTRACKER_APP_KEY;
  
  // A key is "missing" if it is undefined, null, empty, or literally the string "undefined"
  const isValidKey = (key: string) => key && key !== 'undefined' && key !== 'null' && key.length > 5;
  
  console.log(`[ArcTracker] DIAGNOSTIC: Attempting fetch. AppKey Present: ${!!appKey}, AppKey Length: ${appKey?.length || 0}, AppKey First 4: ${appKey?.substring(0, 4) || 'N/A'}`);
  console.log(`[ArcTracker] DIAGNOSTIC: UserKey Valid? ${isValidKey(userKey)}`);
  
  if (!appKey || !isValidKey(userKey)) {
    throw new Error(`ArcTracker keys invalid (App: ${!!appKey}, UserKey: ${isValidKey(userKey)})`);
  }

  const finalQuery = query.includes('locale=') ? query : (query ? `${query}&locale=en` : 'locale=en');
  const versionPath = version === 'v1' ? 'v1' : 'v2';
  const url = `https://arctracker.io/api/${versionPath}/user/${endpoint}?${finalQuery}`;
  
  try {
    const response = await axios.get(url, {
      headers: {
        'X-App-Key': appKey,
        'Authorization': `Bearer ${userKey}`,
        'Accept': 'application/json',
        'platform': 'xbox', // Xbox support
        'x-embark-platform': 'xbl'
      }
    });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      console.error(`[ArcTracker] API error ${error.response.status}:`, JSON.stringify(error.response.data));
      const body = error.response.data || {};
      if (body.error?.code === 'disabled_key') {
        throw new Error('CRITICAL: The SHiESTY_APP_KEY is currently disabled by ArcTracker. Please update ARCTRACKER_APP_KEY in Settings.');
      }
      if (error.response.status === 401 || error.response.status === 403) {
         console.warn(`[ArcTracker] 401/403 for ${endpoint}. The User Key or App Key is invalid. Check env block.`);
         return { data: {}, items: [], rounds: [], error: true, code: error.response.status };
      }
    } else {
      console.error(`[ArcTracker] API error: ${error.message}`);
    }
    throw error;
  }
}

export async function fetchPublicArc(endpoint: string) {
  return (await axios.get(`https://arctracker.io/api/${endpoint}`)).data;
}

// New v1 personal endpoints as per task
export async function fetchV1Personal(endpoint: 'stats' | 'inventory' | 'blueprints', userKey: string) {
  return fetchArcTracker(endpoint, '', userKey, 'v1');
}

// Xbox proxy
export async function fetchXboxStash(userKey?: string) {
  if (xboxToken) {
    return await fetchXboxInventory();
  }
  console.warn('[ArcTracker] No Xbox token, falling back to ArcTracker stash');
  if (userKey) {
    return fetchArcTracker('stash', 'per_page=500', userKey);
  }
  return null;
}
