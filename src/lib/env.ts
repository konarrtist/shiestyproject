/**
 * Universal environment variable accessor that works in both
 * Node.js (server) and Vite (browser) environments.
 */

export const getEnv = () => {
  // 1. Check for Node.js process.env
  if (typeof process !== "undefined" && process.env) {
    return process.env;
  }

  // 2. Check for Vite's import.meta.env
  if (typeof import.meta !== "undefined" && (import.meta as any).env) {
    return (import.meta as any).env;
  }

  // 3. Fallback to empty object
  return {};
};

export const env = getEnv();

// --- XBOX / EMBARK TOKEN ---
export const xboxToken =
  env.XBOX_TOKEN ||
  env.EMBARK_SESSION_TOKEN ||
  (typeof localStorage !== "undefined"
    ? localStorage.getItem("embark_session_token")
    : null);

// --- ARCTRACKER APP KEY ---
export const appKey = env.ARCTRACKER_APP_KEY || env.ARCTRACKER_APP;

// --- ARCTRACKER USER KEY ---
export const userKey =
  env.ARC_TRACKER_USER_KEY || env.ARCTRACKER_USER_KEY || env.ARCTRACKER_KEY;

// --- DISCORD CLIENT ID ---
export const userDiscordId = env.DISCORD_CLIENT_ID;
