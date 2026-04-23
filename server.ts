import dotenv from "dotenv";
dotenv.config();
import express from "express";
import fs from "fs";

import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import passport from "passport";
import { Strategy as DiscordStrategy } from "passport-discord";
import mongoose from "mongoose";
import MongoStore from "connect-mongo";

// Connect to MongoDB
// Connect to MongoDB Syndicate Cluster
const MONGO_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://shiesty:%24Skylynn8%21%21@shiesty.izjkkiy.mongodb.net/shiesty?retryWrites=true&w=majority";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("[Database] MongoDB Connected."))
  .catch((err) => console.error("[Database] MongoDB Connection Error:", err));

// Define Persistent Schemas
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    id: { type: String, required: true, unique: true }, // Discord ID
    username: String,
    avatar: String,
    arcTrackerKey: String,
    metaforgeId: String,
    lastActive: { type: Date, default: Date.now },
  }),
);

const MarketListing = mongoose.model(
  "MarketListing",
  new mongoose.Schema({
    sellerId: String,
    sellerName: String,
    item: Object,
    price: Number,
    createdAt: { type: Date, default: Date.now },
  }),
);

const GlobalSettings = mongoose.model(
  "GlobalSettings",
  new mongoose.Schema({
    appKey: String,
    masterUserKey: String,
    masterStoreKey: String,
    updatedAt: { type: Date, default: Date.now },
  }),
);

async function getUserArcKey(userId: string): Promise<string> {
  const user = await User.findOne({ id: userId });
  return user?.arcTrackerKey || getMasterUserKey();
}

import { ApiEngine } from "./src/services/apiEngine.ts";

// Simple TTL Cache to prevent redundant API calls
const cache = new Map<string, { data: any; expiry: number }>();
const workingEndpointCache = new Map<string, string>(); // Cache working URLs for MetaForge
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCache(key: string) {
  const cached = cache.get(key);
  if (cached && Date.now() < cached.expiry) {
    console.log(`[Cache] Hit: ${key}`);
    return cached.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: any) {
  cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper for fetch with timeout
async function fetchWithTimeout(url: string, options: any = {}) {
  const { timeout = 8000 } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    throw error;
  }
}

// Consolidated Key Retrieval (supports both naming conventions)
const getAppKey = () =>
  (process.env.ARCTRACKER_APP || process.env.ARCTRACKER_APP_KEY || "").trim();
const getMasterUserKey = () =>
  (
    process.env.ARCTRACKER_KEY ||
    process.env.ARCTRACKER_USER_KEY ||
    process.env.ARC_TRACKER_USER_KEY ||
    ""
  ).trim();
const getMasterStoreKey = () =>
  (process.env.STORE_KEY || process.env.STORE_USER_KEY || "").trim() ||
  getMasterUserKey();
const getMasterMetaforgeId = () => (process.env.METAFORGE_ID || "").trim();

// Helper to fetch from ArcTracker API
async function fetchArcTracker(endpoint: string, query = "", userId?: string) {
  const appKey = getAppKey();
  if (!appKey) throw new Error("ArcTracker App key missing.");

  // Fetch key from database if userId is provided, else fallback to env
  const userKey = userId ? await getUserArcKey(userId) : getMasterUserKey();

  if (!userKey) {
    throw new Error(
      "ArcTracker User key missing. Link your account in settings.",
    );
  }

  const urlObj = new URL(`https://arctracker.io/api/v2/user/${endpoint}`);
  const params = new URLSearchParams(query);
  if (!params.has("locale")) params.set("locale", "en");
  urlObj.search = params.toString();

  console.log(`[ArcTracker] Fetching secure ${urlObj.toString()}`);
  try {
    const response = await fetchWithTimeout(urlObj.toString(), {
      headers: {
        "X-App-Key": appKey,
        Authorization: `Bearer ${userKey}`,
        Accept: "application/json",
        "User-Agent":
          "SHiESTY-RAiDERS-Companion/1.0 (Arc Raiders Community App)",
      },
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        // Return a mock object so the app doesn't fatally crash
        console.warn(
          `[ArcTracker] 401 Unauthorized for ${endpoint}. Using empty mock data.`,
        );
        return {
          data: null,
          error: true,
          code: 401,
          message: "Unauthorized API Key",
        };
      }
      const errorText = await response.text();
      throw new Error(
        `ArcTracker API error (${response.status}): ${response.statusText}`,
      );
    }
    return await response.json();
  } catch (error: any) {
    console.error(`[ArcTracker] Fetch failed for ${endpoint}:`, error.message);
    throw error;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  //github.com/Teyk0o/ARDB/tree/main  // Integrated bot spawner disabled. PM2 is managing the bot as a dedicated process.
  https: console.log(
    "[Server] Syndicate Uplink established. External bot management active.",
  );

  // Session middleware
  app.set("trust proxy", 1);
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "shiesty-syndicate-v3-auth",
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: MONGO_URI }),
      cookie: {
        // SMART COOKIE LOGIC:
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "lax" : "none",
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  );

  // Passport middleware
  app.use(passport.initialize());
  app.use(passport.session());

  // Passport strategy
  const discordClientId = (process.env.DISCORD_CLIENT_ID || "").trim();
  const discordClientSecret = (process.env.DISCORD_CLIENT_SECRET || "").trim();

  console.log(
    `[OAuth] Discord Config: ID=${discordClientId ? "Present" : "Missing"}, Secret=${discordClientSecret ? "Present" : "Missing"}`,
  );

  if (discordClientId && discordClientSecret) {
    passport.use(
      new DiscordStrategy(
        {
          clientID: discordClientId,
          clientSecret: discordClientSecret,
          callbackURL: `${process.env.APP_URL || "http://localhost:3000"}/api/auth/discord/callback`,
          scope: ["identify", "email"],
          state: false, // Disable state to prevent loops in iframe/proxy environments
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            console.log(
              `[OAuth] Discord Strategy callback reached for user: ${profile.username} (${profile.id})`,
            );

            const user = await User.findOneAndUpdate(
              { id: profile.id },
              {
                username: profile.username,
                avatar: profile.avatar,
                lastActive: new Date(),
              },
              { upsert: true, new: true },
            );

            return done(null, user);
          } catch (error) {
            console.error("[OAuth] Error in Discord strategy callback:", error);
            return done(error as any);
          }
        },
      ),
    );
  } else {
    console.warn(
      "[OAuth] Discord Client ID or Secret is missing. Authentication will not work.",
    );
  }

  passport.serializeUser((user: any, done) => {
    done(null, { id: user.id, username: user.username });
  });
  passport.deserializeUser((obj: any, done) => done(null, obj));

  // Request logging
  app.use(express.json()); // For /api/settings POST body

  app.use((req, res, next) => {
    console.log(
      `[Server] ${req.method} ${req.url} - Host: ${req.headers.host} - Proto: ${req.headers["x-forwarded-proto"]}`,
    );
    next();
  });

  app.get("/ping", (req, res) => {
    res.send("pong");
  });

  // OAuth Routes
  app.get("/api/auth/discord", (req, res, next) => {
    const callbackURL = `${getAppUrl(req)}/api/auth/discord/callback`;
    console.log(`[OAuth] Redirecting to Discord with callback: ${callbackURL}`);
    passport.authenticate("discord", { callbackURL })(req, res, next);
  });

  app.get("/api/auth/user", (req: any, res) => {
    res.json(req.user || null);
  });

  app.get("/api/auth/logout", (req: any, res) => {
    req.logout(() => {
      res.redirect("/");
    });
  });

  const getAppUrl = (req: any) => {
    // 1. STICKY FAIL-SAFE: Always prefer the manually set APP_URL if it exists
    let envUrl = process.env.APP_URL;
    if (envUrl) {
      const stableUrl = envUrl.endsWith("/") ? envUrl.slice(0, -1) : envUrl;
      console.log(`[OAuth] Using forced APP_URL from env: ${stableUrl}`);
      return stableUrl;
    }

    // 2. DYNAMIC DETECTION: Fallback to guessing if env var is missing
    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.get("host");

    // Handle comma-separated values from proxies (e.g., "http,https")
    const proto = protocol.includes(",")
      ? protocol.split(",")[0].trim()
      : protocol;
    const derivedUrl = `${proto}://${host}`;

    console.log(`[OAuth] Using derived APP_URL: ${derivedUrl}`);
    return derivedUrl;
  };

  app.get("/api/auth/url", (req, res) => {
    const clientId = process.env.DISCORD_CLIENT_ID;
    const appUrl = getAppUrl(req);
    const redirectUri = `${appUrl}/api/auth/discord/callback`;

    console.log(
      `[OAuth] Generating auth URL. App URL: ${appUrl}, Redirect URI: ${redirectUri}`,
    );

    const params = new URLSearchParams({
      client_id: clientId || "",
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify email",
      prompt: "consent",
    });

    res.json({
      url: `https://discord.com/oauth2/authorize?${params.toString()}`,
    });
  });

  app.get(
    "/api/auth/discord/callback",
    (req: any, res: any, next) => {
      try {
        const appUrl = getAppUrl(req);
        const redirectUri = `${appUrl}/api/auth/discord/callback`;
        console.log(`[OAuth] Callback received. Redirect URI: ${redirectUri}`);

        if (req.query.error) {
          console.error(`[OAuth] Discord returned error: ${req.query.error}`);
          return res.redirect(`/?error=${req.query.error}`);
        }

        passport.authenticate(
          "discord",
          { callbackURL: redirectUri },
          (err: any, user: any, info: any) => {
            if (err) {
              console.error("[OAuth] Passport authentication error:", err);
              return res.redirect(
                `/?error=auth_failed&detail=${encodeURIComponent(err.message || "unknown_error")}`,
              );
            }
            if (!user) {
              console.warn("[OAuth] No user returned from Discord");
              return res.redirect("/?error=auth_failed");
            }
            req.logIn(user, (loginErr: any) => {
              if (loginErr) {
                console.error("[OAuth] Session login error:", loginErr);
                return res.redirect(
                  `/?error=auth_failed&detail=${encodeURIComponent(loginErr.message || "session_error")}`,
                );
              }
              console.log(
                `[OAuth] Session established for: ${user?.username || user?.id}`,
              );
              next();
            });
          },
        )(req, res, next);
      } catch (unexpectedErr: any) {
        console.error(
          "[OAuth] Unexpected error in callback handler:",
          unexpectedErr,
        );
        return res.redirect(
          `/?error=server_error&detail=${encodeURIComponent(unexpectedErr.message || "unexpected")}`,
        );
      }
    },
    async (req: any, res) => {
      try {
        const user = req.user as any;
        console.log(
          `[OAuth] Authentication successful for user: ${user?.username}`,
        );

        const isXhr = req.xhr || req.headers.accept?.indexOf("json") > -1;
        if (isXhr) return res.json({ success: true });

        res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/dashboard';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
      } catch (finalErr: any) {
        console.error("[OAuth] Error in success handler:", finalErr);
        res
          .status(500)
          .send("Authentication succeeded but failed to render response.");
      }
    },
  );

  app.get("/api/stats", async (req: any, res) => {
    const user = req.user as any;
    let { userKey, metaforgeId } = req.query;

    if (user?.id) {
      const dbUser = await User.findOne({ id: user.id });
      if (dbUser) {
        if (!userKey || userKey === "undefined") userKey = dbUser.arcTrackerKey;
        if (!metaforgeId || metaforgeId === "undefined")
          metaforgeId = dbUser.metaforgeId;
      }
    }

    try {
      const stats = await ApiEngine.getPlayerStats(
        userKey as string,
        metaforgeId as string,
        user?.id,
      );

      res.json(stats);
    } catch (error: any) {
      console.error(`[API] /api/stats error:`, error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/stats/:id", async (req: any, res) => {
    const { id } = req.params;
    try {
      const userKey = getMasterUserKey();
      const metaforgeId = id || getMasterMetaforgeId();
      const discordId = null;

      const stats = await ApiEngine.getPlayerStats(
        userKey,
        metaforgeId,
        discordId,
      );
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Master ArcTracker Proxy - Strictly Session Based
  const arcProxy = async (
    req: any,
    res: any,
    endpoint: string,
    useStoreKey = false,
  ) => {
    const user = req.user as any;
    let userKey = req.headers["x-user-key"] as string;
    const appKey = getAppKey();

    if (user?.id && (!userKey || userKey === "undefined")) {
      const dbUser = await User.findOne({ id: user.id });
      if (dbUser?.arcTrackerKey) userKey = dbUser.arcTrackerKey;
    }

    const query = new URLSearchParams(req.query as any).toString();
    const finalKey = useStoreKey
      ? getMasterStoreKey()
      : userKey && userKey !== "undefined" && userKey !== "null"
        ? userKey
        : getMasterUserKey();

    if (finalKey) {
      console.log(
        `[Proxy] Debug: Using key ending in -${finalKey.slice(-4)} for ${endpoint}`,
      );
    }

    if (!appKey || !finalKey) {
      return res.status(401).json({
        error:
          "Identity verification required. Connect your tokens in settings.",
      });
    }

    const cacheKey = `arc_${endpoint}_${finalKey}_${query}`;
    const cachedResult = getCache(cacheKey);
    if (cachedResult) return res.json(cachedResult);

    const urlObj = new URL(`https://arctracker.io/api/v2/user/${endpoint}`);
    const params = new URLSearchParams(query);
    if (!params.has("locale")) params.set("locale", "en");
    urlObj.search = params.toString();

    console.log(
      `[ArcTracker] Proxying ${urlObj.toString()} (Store: ${useStoreKey})`,
    );

    try {
      const response = await fetchWithTimeout(urlObj.toString(), {
        headers: {
          "X-App-Key": appKey,
          Authorization: `Bearer ${finalKey}`,
          Accept: "application/json",
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        if (response.status === 401 || response.status === 403) {
          console.warn(
            `[ArcTracker] 401/403 for ${endpoint}. Fallback object returned.`,
          );
          return res.status(response.status).json({
            data: {},
            error: "Invalid Token",
            status: response.status,
          });
        }

        console.error(
          `[ArcTracker] Upstream API error (${response.status}) for ${endpoint}: ${errorText}`,
        );

        let errorMessage = "ArcTracker API error";
        try {
          const errJson = JSON.parse(errorText);
          if (
            errJson.error?.code === "disabled_key" ||
            errJson.code === "disabled_key"
          ) {
            errorMessage =
              "CRITICAL: The ARCTRACKER_APP key is currently disabled. Update your .env or Settings with a fresh key.";
          } else if (errJson.error?.message) {
            errorMessage = errJson.error.message;
          }
        } catch (e) {}

        return res
          .status(response.status)
          .json({ error: errorMessage, status: response.status });
      }
      const data = await response.json();
      setCache(cacheKey, data);
      res.status(response.status).json(data);
    } catch (error: any) {
      console.error(`[ArcTracker] Error proxying ${endpoint}:`, error.message);
      res
        .status(500)
        .json({ error: "ArcTracker proxy failed", detail: error.message });
    }
  };

  // ArcTracker Proxies (Main Account)
  app.get("/api/profile", (req, res) => arcProxy(req, res, "profile"));
  app.get("/api/rounds", (req, res) => arcProxy(req, res, "rounds"));
  app.get("/api/stash", (req, res) => arcProxy(req, res, "stash"));
  app.get("/api/blueprints", (req, res) => arcProxy(req, res, "blueprints"));
  app.get("/api/quests", (req, res) => arcProxy(req, res, "quests"));
  app.get("/api/hideout", (req, res) => arcProxy(req, res, "hideout"));
  app.get("/api/loadout", (req, res) => arcProxy(req, res, "loadout"));
  app.get("/api/projects", (req, res) => arcProxy(req, res, "projects"));

  // ArcTracker Proxies (Store/Trading Account)
  app.get("/api/store-inventory", (req, res) =>
    arcProxy(req, res, "stash", true),
  );
  app.get("/api/store-blueprints", (req, res) =>
    arcProxy(req, res, "blueprints", true),
  );
  app.get("/api/store-profile", (req, res) =>
    arcProxy(req, res, "profile", true),
  );

  // Public Store Logic
  app.get("/api/public-store", async (req, res) => {
    const appKey = getAppKey();
    const storeKey = getMasterStoreKey();

    if (!appKey || !storeKey) {
      return res.status(400).json({ error: "Store configuration missing" });
    }

    const stashUrl = new URL("https://arctracker.io/api/v2/user/stash");
    stashUrl.searchParams.set("locale", "en");
    stashUrl.searchParams.set("page", "1");
    stashUrl.searchParams.set("per_page", "500");
    stashUrl.searchParams.set("sort", "name");

    try {
      const [stashRes, profileRes] = await Promise.all([
        fetchWithTimeout(stashUrl.toString(), {
          headers: { "X-App-Key": appKey, Authorization: `Bearer ${storeKey}` },
        }),
        fetchWithTimeout(`https://arctracker.io/api/v2/user/profile`, {
          headers: { "X-App-Key": appKey, Authorization: `Bearer ${storeKey}` },
        }),
      ]);

      const stashData = await stashRes.json();
      const profileData = await profileRes.json();

      const items = stashData?.data?.items || [];
      const formatted = items.map((item: any) => ({
        name: typeof item.name === "object" ? item.name.en : item.name,
        quantity: item.quantity || 1,
        category: item.category || "",
        rarity: item.rarity || "",
        icon: item.icon || "",
        id: item.id || "",
      }));

      res.json({
        trader: profileData?.data?.username || "Shiesty Raiders",
        inventory: formatted,
        inventory_count: formatted.length,
      });
    } catch (error: any) {
      res
        .status(500)
        .json({ error: "Public store fetch failed", detail: error.message });
    }
  });

  app.post("/api/market/list", async (req: any, res) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    const { item, price } = req.body;
    try {
      const listing = await MarketListing.create({
        sellerId: req.user.id,
        sellerName: req.user.username,
        item,
        price,
      });

      console.log(
        `[Market] New listing posted by ${req.user.username}: ${item.name}`,
      );
      res.json({ success: true, listing });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/market/list/:id", async (req: any, res) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    try {
      const listing = await MarketListing.findOne({ _id: req.params.id });
      if (!listing || listing.sellerId !== req.user.id) {
        return res.status(403).json({ error: "Unauthorized deletion attempt" });
      }
      await MarketListing.findByIdAndDelete(req.params.id);
      console.log(`[Market] Listing removed by ${req.user.username}`);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/market/active", async (req, res) => {
    const listings = await MarketListing.find().sort({ createdAt: -1 });
    res.json(listings);
  });

  app.get("/api/store", async (req, res) => {
    res.json({ success: true, data: [] });
  });

  // /api/settings - Sync keys for SettingsPage (master keys to GlobalSettings)
  app.get("/api/settings", async (req: any, res) => {
    try {
      const settings = await GlobalSettings.findOne();
      res.json(settings || {});
    } catch (error: any) {
      console.error("[Settings] GET error:", error);
      res.status(500).json({ error: "Settings fetch failed" });
    }
  });

  app.post("/api/settings", async (req: any, res) => {
    if (!req.user) return res.status(401).json({ error: "Auth required" });
    try {
      const { arcTrackerKey, arcTrackerApp, storeKey, metaForgeId, xboxToken } =
        req.body;
      const settings = await GlobalSettings.findOneAndUpdate(
        {},
        {
          appKey: arcTrackerApp,
          masterUserKey: arcTrackerKey,
          masterStoreKey: storeKey,
          metaforgeId: metaForgeId || getMasterMetaforgeId(),
          xboxToken,
          updatedBy: req.user.id,
          updatedAt: new Date(),
        },
        { upsert: true, new: true },
      );
      console.log(`[Settings] Updated by ${req.user.username}`);
      res.json(settings);
    } catch (error: any) {
      console.error("[Settings] POST error:", error);
      res.status(500).json({ error: "Settings save failed" });
    }
  });

  // ArcData Proxies (Source of Truth)
  app.get("/api/arc/items", async (req, res) => {
    try {
      const response = await fetchWithTimeout(
        `https://arcdata.mahcks.com/v1/items?full=true`,
      );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch items from ArcData" });
    }
  });

  app.get("/api/arc/bots", async (req, res) => {
    try {
      const response = await fetchWithTimeout(
        `https://arcdata.mahcks.com/v1/bots`,
      );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch bots from ArcData" });
    }
  });

  app.get("/api/arc/events", async (req, res) => {
    try {
      const response = await fetchWithTimeout(
        `https://arcdata.mahcks.com/v1/map-events`,
      );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res
        .status(500)
        .json({ error: "Failed to fetch map events from ArcData" });
    }
  });

  app.get("/api/arc/maps", async (req, res) => {
    try {
      const response = await fetchWithTimeout(
        `https://arcdata.mahcks.com/v1/maps`,
      );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch maps from ArcData" });
    }
  });

  // ARDB.app Proxy (Legacy)
  app.get("/api/ardb/events", async (req, res) => {
    try {
      const response = await fetchWithTimeout(`https://ardb.app/api/events`);
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch events from ARDB.app" });
    }
  });

  app.get("/api/ardb/items", async (req, res) => {
    try {
      const response = await fetchWithTimeout(`https://ardb.app/api/items`);
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch items from ARDB.app" });
    }
  });

  app.get("/api/ardb/items/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const response = await fetchWithTimeout(
        `https://ardb.app/api/items/${id}`,
      );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      res
        .status(500)
        .json({ error: `Failed to fetch item ${id} from ARDB.app` });
    }
  });

  // Master MetaForge Proxy
  app.get("/api/metaforge/*", async (req, res) => {
    let subpath = req.params[0] || "";
    if (subpath.startsWith("/")) subpath = subpath.substring(1);

    const segments = subpath.split("/");
    const lastSegment = segments[segments.length - 1];
    const query = new URLSearchParams(req.query as any).toString();

    const cacheKey = `metaforge_${subpath}_${query}`;
    const cachedResult = getCache(cacheKey);
    if (cachedResult) return res.json(cachedResult);

    // Efficiency Boost: If we already know which URL works for this subpath, use it immediately
    const knownWorkingUrl = workingEndpointCache.get(subpath);
    if (knownWorkingUrl) {
      const response = await fetchWithTimeout(
        `${knownWorkingUrl}${query ? (knownWorkingUrl.includes("?") ? "&" : "?") + query : ""}`,
      );
      if (response.ok) return res.json(await response.json());
      workingEndpointCache.delete(subpath); // Stale cache
    }

    // Determine if it's a structural raider/stats request or a global one
    const isIdRequest = lastSegment.match(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );

    const urlsToTry = [];

    if (isIdRequest) {
      const id = lastSegment;
      urlsToTry.push(
        `https://metaforge.app/api/arc-raiders/raider/${id}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/arc-raiders/stats/${id}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/player/${id}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/raider/${id}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/stats/${id}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/arc-raiders/raider?id=${id}${query ? `&${query}` : ""}`,
        `https://metaforge.app/api/stats?id=${id}${query ? `&${query}` : ""}`,
        `https://metaforge.app/api/arc-raiders/${subpath}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/${subpath}${query ? `?${query}` : ""}`,
      );
    } else {
      // Global endpoints like weekly-trials, map-data, etc.
      urlsToTry.push(
        `https://metaforge.app/api/arc-raiders/${subpath}${query ? `?${query}` : ""}`,
        `https://metaforge.app/api/${subpath}${query ? `?${query}` : ""}`,
      );

      // Special aliases
      if (subpath === "weekly-trials" || subpath === "trials") {
        urlsToTry.unshift(
          `https://metaforge.app/api/arc-raiders/weekly-trials${query ? `?${query}` : ""}`,
        );
        urlsToTry.unshift(
          `https://metaforge.app/api/weekly-trials${query ? `?${query}` : ""}`,
        );
      }
      if (subpath === "event_timers" || subpath === "metaforge-events") {
        urlsToTry.unshift(
          `https://metaforge.app/api/arc-raiders/event_timers${query ? `?${query}` : ""}`,
        );
      }
    }

    for (const url of urlsToTry) {
      try {
        // console.log(`[MetaForge] Proxying Attempt: ${url}`);
        const response = await fetchWithTimeout(url, {
          timeout: 3500, // Shorter timeout for individual probes to prevent total request hang
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
            Accept: "application/json",
            Referer: "https://metaforge.app/",
          },
        });

        if (!response.ok) {
          // Silently retry others instead of logging 404s constantly
          continue;
        }

        const data = await response.json();
        workingEndpointCache.set(subpath, url.split("?")[0]); // Save the successful base URL
        setCache(cacheKey, data);
        res.json(data);
        return;
      } catch (error: any) {
        // Ignore timeout loops
      }
    }

    // If we get here, all attempts failed (keep log minimal)
    console.warn(
      `[MetaForge] Sync for ${lastSegment} delayed - downstream API offline.`,
    );
    res.status(200).json({
      error: false,
      isOffline: true,
      message: "Upstream API unavailable",
      active: {}, // Match expecting structure for weekly-trials
      blueprints: [],
      codex: {},
      combatMetrics: {},
      raidHistory: [],
    });
  });

  // Proxy for RaidTheory GitHub Data
  app.get("/api/raidtheory/:path", async (req, res) => {
    const { path } = req.params;

    try {
      const response = await fetchWithTimeout(
        `https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/${path}`,
      );
      if (!response.ok)
        throw new Error(
          `RaidTheory API error (${response.status}): ${response.statusText}`,
        );
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error(`Error fetching RaidTheory ${path}:`, error);
      res.status(500).json({
        error: "Failed to fetch from RaidTheory",
        details: error.message,
      });
    }
  });

  // URL Shortener Proxy
  app.get("/api/shorten", async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "URL required" });
    try {
      const response = await fetch(
        `https://is.gd/create.php?format=simple&url=${encodeURIComponent(url as string)}`,
      );
      if (!response.ok) throw new Error("Shortener service failed");
      const shortUrl = await response.text();
      res.json({ shortUrl });
    } catch (error: any) {
      console.error("[Shortener] Error:", error.message);
      res.status(500).json({ error: "Failed to shorten URL" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "build");
    console.log(
      `[Server] Production mode. Serving static files from: ${distPath}`,
    );

    app.use(express.static(distPath));

    app.get("*", (req, res) => {
      const indexPath = path.join(distPath, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res
          .status(404)
          .send("Application index.html not found. Please check build output.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
