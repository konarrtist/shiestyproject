import React, { useEffect, useState, useMemo } from "react";
import {
  fetchStats,
  fetchBlueprints,
  fetchHideout,
  fetchWeeklyTrials,
} from "../lib/api";
import {
  User,
  Shield,
  Package,
  Skull,
  TrendingUp,
  Coins,
  Trophy,
  Database,
  Activity,
  ShoppingCart,
  Target,
} from "lucide-react";
import { getMapImageUrl } from "../lib/mapUtils";
import { RaiderBackdrop } from "./RaiderBackdrop";

interface DashboardProps {
  setActiveTab: (tab: string) => void;
}

interface ApiData {
  [key: string]: any;
  error?: string;
}

class DashboardErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError)
      return (
        <div className="text-white p-10 text-center">UPLINK_OFFLINE_FOR_UI</div>
      );
    return this.props.children;
  }
}

export default function DashboardPage({ setActiveTab }: DashboardProps) {
  return (
    <DashboardErrorBoundary>
      <DashboardContent setActiveTab={setActiveTab} />
    </DashboardErrorBoundary>
  );
}

function DashboardContent({ setActiveTab }: DashboardProps) {
  const [showIntro, setShowIntro] = useState(true);
  const [profile, setProfile] = useState<ApiData | null>(null);
  const [loadout, setLoadout] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [codex, setCodex] = useState<any>(null);
  const [rounds, setRounds] = useState<ApiData | null>(null);
  const [blueprints, setBlueprints] = useState<ApiData | null>(null);
  const [hideout, setHideout] = useState<ApiData | null>(null);
  const [trials, setTrials] = useState<any>(null);
  const [storeStash, setStoreStash] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState("");
  const [loading, setLoading] = useState(true); // Keep loading state for overall dashboard
  const [appError, setAppError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchStats()
      .then((s: any) => {
        if (s && s.error) {
          setAppError(s.error);
          setLoading(false);
          return;
        }

        if (s && !s.error) {
          setProfile(s.profile || null);
          setLoadout(s.loadout || {});
          setMetrics(s.combatMetrics || {});
          setCodex(s.machineCodex || {});
          setRounds(s.raidHistory || null);

          fetchWeeklyTrials().then((t) => setTrials(t));

          // Fetch Syndicate Store Hub Data (Your trading account)
          fetch("/api/public-store")
            .then((res) => res.json())
            .then((data) => {
              if (data?.inventory) setStoreStash(data.inventory);
            })
            .catch(console.error);

          Promise.allSettled([fetchBlueprints(), fetchHideout()]).then(
            ([b, h]) => {
              if (b.status === "fulfilled" && b.value)
                setBlueprints(b.value as ApiData);
              if (h.status === "fulfilled" && h.value)
                setHideout(h.value as ApiData);
              setLoading(false);
            },
          );
        }
      })

      .catch(() => {
        setAppError("UPLINK_CONNECTION_TERMINATED: SYNDICATE_HANDSHAKE_FAILED");
        setLoading(false);
      });
  }, []);

  const profileData = profile || {};
  const loadoutData = loadout || {};
  const roundsData = (Array.isArray(rounds) ? rounds : []) as any[];
  const combatMetrics = metrics || {};
  const bpData = blueprints?.data || {};
  const machineCodex = codex?.other || {};
  const hideoutData = hideout || {};

  let facilities =
    (combatMetrics as any).facilityLevels ||
    (combatMetrics as any).facility_levels ||
    (hideoutData as any).workbenchLevel ||
    (hideoutData as any).facilities ||
    (hideoutData as any).upgrades ||
    {};

  // Safely parse values
  const parseNum = (val: any) => {
    if (val === null || val === undefined) return 0;
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const numMatch = val.match(/([\d.,]+)/);
      if (numMatch) return parseFloat(numMatch[1].replace(/,/g, ""));
    }
    return 0;
  };

  const tokensValue = parseNum(
    profileData.tokens ||
      profileData.extractionTokens ||
      profileData.extraction_tokens ||
      0,
  );
  const xpInfo = parseNum(
    combatMetrics.totalXp ||
      combatMetrics.total_xp ||
      profileData.totalXp ||
      profileData.xp ||
      0,
  );
  const coinsValue = parseNum(
    profileData.coins || profileData.currency || profileData.raiderDollars || 0,
  );
  const credsValue = parseNum(profileData.creds || 0);

  const xpValue = Number(xpInfo);
  let currentLevel =
    profileData.tier ||
    profileData.rank ||
    profileData.level ||
    Math.min(75, Math.floor(xpValue / 5000) + 1);

  const XP_PER_LEVEL = 5000;
  const progressInLevel = xpValue % XP_PER_LEVEL;
  const overallTo75 = Math.min(100, (xpValue / (75 * XP_PER_LEVEL)) * 100);

  // Expedition 2 Stage Logic (5 Stages)
  const expStage = Math.min(5, Math.floor(currentLevel / 15) + 1);
  const STAGE_NAMES = [
    "Initial Contact",
    "Operational Setup",
    "Data Infiltration",
    "Machine Synthesis",
    "Riven Apex",
  ];
  const currentStageName = STAGE_NAMES[expStage - 1];

  const currentLoadout = useMemo(() => {
    if (!loadoutData?.data?.slots) return [];
    return loadoutData.data.slots
      .map((s: any) => {
        if (!s) return null;
        const itemSource = s.item || s;
        const rawName = itemSource?.itemId || s.itemId || "Unknown";
        return {
          name: rawName.replace(/-/g, " "),
          rarity: itemSource?.rarity || "Common",
          icon: `https://cdn.metaforge.app/arc-raiders/icons/${rawName}.webp`,
        };
      })
      .filter(Boolean);
  }, [loadoutData]);

  const biggestScore = useMemo(() => {
    return [...roundsData].sort(
      (a, b) => (b.netValue || b.rdValue || 0) - (a.netValue || a.rdValue || 0),
    )[0];
  }, [roundsData]);

  const mapAverages = useMemo(() => {
    if (
      !combatMetrics.mapPerformance ||
      combatMetrics.mapPerformance.length === 0
    )
      return [];
    return combatMetrics.mapPerformance
      .map((m: any) => ({
        mapName: m.name || m.map_name || "UNKNOWN",
        avgLoot:
          m.avg_profit ||
          Math.floor((m.total_profit || 0) / (m.total_raids || 1)),
        count: m.total_raids || 0,
        successRate: m.success_rate || m.survival_rate || 50,
      }))
      .sort((a: any, b: any) => b.count - a.count);
  }, [combatMetrics.mapPerformance]);

  if (showIntro) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
        <video
          autoPlay
          muted
          onEnded={() => setShowIntro(false)}
          className="w-full h-full object-cover opacity-80"
        >
          <source src="/intro.mp4" type="video/mp4" />
        </video>
        <button
          onClick={() => setShowIntro(false)}
          className="absolute bottom-10 right-10 px-6 py-2 border border-[#39FF14] text-[#39FF14] font-black text-[10px] uppercase tracking-widest hover:bg-[#39FF14] hover:text-black transition-all"
        >
          SKIP_SEQUENCE
        </button>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen bg-transparent text-white selection:bg-[#39FF14] selection:text-black pb-20 pt-10">
      {/* Persistent Background Uplink */}
      <RaiderBackdrop />

      {/* HEADER METRICS (Single Line) */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 mb-4">
        <div className="bg-[#111] border border-[#222] p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-6 text-[10px] uppercase font-data tracking-widest text-[#71717A]">
            <div>
              <span className="text-[#444] mr-2">USERNAME:</span>{" "}
              <span className="text-white">
                {profileData.username || "OPERATIVE"}
              </span>
            </div>
            <div>
              <span className="text-[#444] mr-2">EMBARK_ID:</span>{" "}
              <span className="text-[#39FF14]">
                {profileData.embark_id || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[#444] mr-2">VANGUARD RANK:</span>{" "}
              <span className="text-[#00D1FF] font-black">{currentLevel}</span>
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex justify-between mb-1">
                <span className="text-[#444]">VANGUARD_PROGRESS_TO_75</span>
                <span className="text-white font-black">
                  {overallTo75.toFixed(1)}%
                </span>
              </div>
              <div className="h-1 bg-black border border-[#222] relative overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#00D1FF] to-[#39FF14] shadow-[0_0_10px_#39FF1466]"
                  style={{ width: `${overallTo75}%` }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[7px] text-[#444] uppercase">
                  Level_Progress
                </span>
                <span className="text-[7px] text-white font-data">
                  {progressInLevel.toLocaleString()} / 5,000 XP
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {appError && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 mb-6">
          <div className="raider-box p-4 border-l-4 border-[#FF073A] bg-[#FF073A]/10 relative overflow-hidden group">
            <div className="scanline" />
            <p className="text-[11px] text-[#FF073A] p-2 font-data uppercase tracking-widest">
              {appError}
            </p>
          </div>
        </div>
      )}

      {/* SHiESTY TACTICAL BENTO DASHBOARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 px-4 md:px-8 max-w-7xl mx-auto mt-8">
        {/* Trial Rank */}
        <div className="raider-box p-6 bg-[#080808] border border-[#222] flex flex-col items-center justify-center">
          <Trophy className="w-6 h-6 text-[#FFB800] mb-2" />
          <span className="text-[8px] text-[#71717A] font-data uppercase mb-1">
            TRIALS_RANK
          </span>
          <span className="text-2xl font-black text-white">
            #{trials?.rank || "N/A"}
          </span>
        </div>

        {/* Net Profit Card */}
        <div className="raider-box p-5 bg-[#050505] border-l-4 border-l-[#39FF14]">
          <div className="flex items-center gap-2 mb-2">
            <Coins className="w-4 h-4 text-[#39FF14]" />
            <span className="text-[9px] text-[#71717A] uppercase font-data">
              NET_PROFIT
            </span>
          </div>
          <p className="text-2xl font-black text-[#39FF14]">
            $
            {parseNum(
              combatMetrics.netProfit || profileData.net_worth || 0,
            ).toLocaleString()}
          </p>
        </div>

        {/* Survival Rate Card */}
        <div className="raider-box p-5 bg-[#050505] border-l-4 border-l-[#00D1FF]">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-[#00D1FF]" />
            <span className="text-[9px] text-[#71717A] uppercase font-data">
              EXTRACTION
            </span>
          </div>
          <p className="text-2xl font-black text-white">
            {combatMetrics.extractionRate ||
              combatMetrics.survivalRate ||
              profileData.survival_rate ||
              0}
            %
          </p>
        </div>

        {/* PvP/PvE Card */}
        <div className="raider-box p-5 bg-[#050505] border-l-4 border-l-[#FF073A]">
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-1">
              <Target className="w-3 h-3 text-[#FF073A]" />
              <span className="text-[8px] text-[#71717A] uppercase">PVP</span>
            </div>
            <div className="flex items-center gap-1">
              <Skull className="w-3 h-3 text-[#71717A]" />
              <span className="text-[8px] text-[#71717A] uppercase">PVE</span>
            </div>
          </div>
          <div className="flex justify-between items-end">
            <div className="flex flex-col">
              <span className="text-2xl font-black text-white">
                {parseNum(combatMetrics.pvpKills || 0)}
              </span>
              <span className="text-[7px] text-[#71717A]">
                ACCURACY: {combatMetrics.accuracy || 0}%
              </span>
            </div>
            <span
              className="text-lg font-black text-[#444] mb-0.5"
              title="Bot Kills"
            >
              {parseNum(combatMetrics.arcDestroyed || 0)}
            </span>
          </div>
        </div>

        {/* Containers Looted */}
        <div className="raider-box p-5 bg-[#050505] border-l-4 border-l-[#FFB800]">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-4 h-4 text-[#FFB800]" />
            <span className="text-[9px] text-[#71717A] uppercase font-data">
              CONTAINERS_LOOTED
            </span>
          </div>
          <p className="text-2xl font-black text-white">
            {parseNum(
              combatMetrics.containersLooted ||
                profileData.containers_looted ||
                0,
            ).toLocaleString()}
          </p>
        </div>

        {/* Syndicate Operational Status */}
        <div className="col-span-1 md:col-span-2 raider-box p-5 bg-[#080808] border border-[#39FF14]/20">
          <div className="flex items-center justify-between border-b border-[#222] pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#39FF14]" />
              <span className="text-[9px] text-white font-black uppercase tracking-widest">
                SYNDICATE_OPERATIONAL_STATUS
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#71717A] uppercase font-data">
                ArcTracker
              </span>
              <div className="flex items-center gap-2 px-2 py-1 bg-black border border-[#222]">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${combatMetrics.arcTrackerKey ? "bg-[#39FF14] animate-pulse" : "bg-red-500"}`}
                />
                <span className="text-[10px] font-black text-white">
                  {combatMetrics.arcTrackerKey ? "UPLINK_ACTIVE" : "OFFLINE"}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#71717A] uppercase font-data">
                Store Protocol
              </span>
              <div className="flex items-center gap-2 px-2 py-1 bg-black border border-[#222]">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${combatMetrics.storeKey ? "bg-[#39FF14] animate-pulse" : "bg-red-500"}`}
                />
                <span className="text-[10px] font-black text-white">
                  {combatMetrics.storeKey ? "SYNC_READY" : "OFFLINE"}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#71717A] uppercase font-data">
                Xbox Token
              </span>
              <div className="flex items-center gap-2 px-2 py-1 bg-black border border-[#222]">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${combatMetrics.xboxToken ? "bg-[#39FF14]" : "bg-red-500"}`}
                />
                <span className="text-[10px] font-black text-white">
                  {combatMetrics.xboxToken ? "AUTH_VALID" : "EXPIRED"}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#71717A] uppercase font-data">
                MetaForge
              </span>
              <div className="flex items-center gap-2 px-2 py-1 bg-black border border-[#222]">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${combatMetrics.metaForgeId ? "bg-[#00D1FF]" : "bg-red-500"}`}
                />
                <span className="text-[10px] font-black text-white">
                  {combatMetrics.metaForgeId ? "UUID_LINKED" : "UNSET"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Syndicate Market Hub (Live Trading Account) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-4 raider-box p-5 bg-[#080808] border border-[#FFB800]/20">
          <div className="flex items-center justify-between border-b border-[#222] pb-2 mb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#FFB800]" />
              <span className="text-[9px] text-white font-black uppercase tracking-widest">
                LIVE_TRADING_HUB_INVENTORY
              </span>
            </div>
            <button
              onClick={() => setActiveTab("store")}
              className="text-[8px] text-[#FFB800] hover:underline uppercase font-black"
            >
              OPEN_MARKETPLACE
            </button>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2 max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
            {storeStash.length > 0 ? (
              storeStash.slice(0, 16).map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="aspect-square bg-black border border-[#222] p-1 flex items-center justify-center relative group hover:border-[#FFB800] transition-colors"
                  title={`${item.name} x${item.quantity}`}
                >
                  <img
                    src={item.icon}
                    className="w-6 h-6 object-contain"
                    alt=""
                  />
                  <div className="absolute bottom-0 right-0 bg-[#FFB800] text-black text-[7px] font-black px-0.5">
                    x{item.quantity}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-4 text-center text-[10px] text-[#444] font-data">
                CONNECTING_STORE_UPLINK...
              </div>
            )}
          </div>
        </div>

        {/* Facility Levels (Synced from Stash) */}
        <div className="col-span-1 md:col-span-2 raider-box p-5 bg-[#080808] border border-[#222]">
          <div className="flex items-center justify-between border-b border-[#111] pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#39FF14]" />
              <span className="text-[9px] text-white font-black uppercase tracking-widest">
                FACILITY_LEVELS
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
            {Object.entries(facilities).length > 0 ? (
              Object.entries(facilities)
                .slice(0, 6)
                .map(([key, val]) => (
                  <div
                    key={key}
                    className="bg-black border border-[#222] p-2 flex justify-between items-center group hover:border-[#39FF14] transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-[#111] border border-[#222] flex items-center justify-center">
                        <img
                          src={`https://cdn.metaforge.app/arc-raiders/icons/facility-${key.toLowerCase().replace(/_/g, "-")}.webp`}
                          className="w-3 h-3 object-contain opacity-50 group-hover:opacity-100"
                          onError={(e) =>
                            (e.currentTarget.style.display = "none")
                          }
                        />
                      </div>
                      <span className="text-[9px] text-[#71717A] font-data uppercase">
                        {key.replace(/_/g, " ")}
                      </span>
                    </div>
                    <span className="text-xs font-black text-white">
                      LV.{String(val)}
                    </span>
                  </div>
                ))
            ) : (
              <div className="col-span-2 py-4 text-center text-[10px] text-[#444] font-data">
                NO_FACILITY_DATA
              </div>
            )}
          </div>
        </div>

        {/* Machine Codex (Crawled Intelligence) */}
        <div className="col-span-1 md:col-span-2 raider-box p-5 bg-[#080808] border border-[#222]">
          <div className="flex items-center justify-between border-b border-[#111] pb-2 mb-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF073A]" />
              <span className="text-[9px] text-white font-black uppercase tracking-widest">
                MACHINE_CODEX_INTEL
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
            {Object.entries(machineCodex).length > 0 ? (
              Object.entries(machineCodex).map(([name, count]) => (
                <div
                  key={name}
                  className="bg-black border border-[#222] p-2 flex justify-between items-center"
                >
                  <span className="text-[9px] text-[#71717A] font-data uppercase">
                    {name}
                  </span>
                  <span className="text-xs font-black text-white">
                    {String(count)}
                  </span>
                </div>
              ))
            ) : (
              <div className="col-span-2 py-4 text-center text-[10px] text-[#444] font-data">
                SCANNING_DEEP_INTEL...
              </div>
            )}
          </div>
        </div>

        {/* THE BIG SCORE (Span 2x2) */}
        {biggestScore && (
          <div className="md:col-span-2 md:row-span-2 raider-box p-6 bg-[#0A0A0C] border border-[#39FF14]/50 relative overflow-hidden group">
            <div className="scanline" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-4 h-4 text-[#39FF14]" />
                <span className="text-[9px] text-[#39FF14] font-black uppercase tracking-widest">
                  MAXIMUM_YIELD_INCIDENT
                </span>
              </div>
              <h2 className="text-6xl font-black text-[#39FF14] tracking-tighter mb-1">
                $
                {(
                  biggestScore.netValue ||
                  biggestScore.rdValue ||
                  0
                ).toLocaleString()}
              </h2>
              <p className="text-xs text-white/50 uppercase font-data mb-8">
                {biggestScore.mapName || biggestScore.map || "UNKNOWN SECTOR"}
              </p>

              <div className="grid grid-cols-2 gap-4 border-t border-[#222] pt-4">
                <div>
                  <p className="text-[8px] text-[#71717A] uppercase mb-1">
                    TOTAL_KILLS
                  </p>
                  <p className="text-xl font-black text-white">
                    {(biggestScore.botKills || 0) +
                      (biggestScore.raiderKills || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] text-[#71717A] uppercase mb-1">
                    LOOT_COUNT
                  </p>
                  <p className="text-xl font-black text-white">
                    {biggestScore.lootCount || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Map Performance Breakdown (Span 2) */}
        <div className="md:col-span-2 raider-box p-5 bg-[#080808] border border-[#222] min-h-[192px]">
          <div className="flex items-center gap-2 mb-4 border-b border-[#111] pb-2">
            <Target className="w-4 h-4 text-[#FFB800]" />
            <span className="text-[9px] text-white font-black uppercase tracking-widest">
              SECTOR_BREAKDOWN
            </span>
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[120px] pr-2 custom-scrollbar">
            {mapAverages.length > 0 ? (
              mapAverages.map((map: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-black/50 p-2 border border-[#222] rounded"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-[#222] overflow-hidden">
                      <img
                        src={getMapImageUrl(map.mapName)}
                        className="w-full h-full object-cover"
                        alt=""
                      />
                    </div>
                    <span className="text-[10px] font-black text-white uppercase">
                      {map.mapName}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#39FF14] font-black">
                      ${(map.avgLoot || 0).toLocaleString()}
                    </span>
                    <p className="text-[7px] text-[#444] font-data">
                      {map.successRate}% SR
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[9px] text-[#444] text-center py-4">
                NO_SECTOR_DATA
              </p>
            )}
          </div>
        </div>

        {/* Current Loadout (Span 3) */}
        <div className="lg:col-span-3 xl:col-span-4 raider-box bg-[#0A0A0C] border border-[#222]">
          <div className="px-4 py-3 border-b border-[#222] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#FFB800]" />
              <h3 className="text-[10px] font-black tracking-widest uppercase text-white">
                ACTIVE_LOADOUT
              </h3>
            </div>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 p-3">
            {currentLoadout.map((item: any, idx: number) => {
              const itemName =
                typeof item.name === "object" ? item.name?.en : item.name;
              return (
                <div
                  key={idx}
                  className="aspect-square bg-black border border-[#222] p-1 flex flex-col items-center justify-center relative group"
                >
                  <img
                    src={item.icon}
                    className="w-8 h-8 object-contain drop-shadow"
                    onError={(e) =>
                      (e.currentTarget.src =
                        "https://cdn.metaforge.app/arc-raiders/icons/item-placeholder.webp")
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Raid Feed (Full Width) */}
        <div className="lg:col-span-4 xl:col-span-6 raider-box bg-black border border-[#222] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#222] flex items-center justify-between bg-[#111]/50">
            <span className="text-[10px] font-black text-[#71717A] tracking-widest flex items-center gap-2">
              <Database className="w-3 h-3" /> RECENT_RAID_ANOMALIES
            </span>
          </div>
          <div className="h-[200px] overflow-y-auto">
            <table className="w-full text-[9px] font-data uppercase">
              <thead className="sticky top-0 bg-black border-b border-[#111]">
                <tr className="text-[#444]">
                  <th className="text-left px-4 py-2">SECTOR_ID</th>
                  <th className="text-left px-4 py-2">OUTCOME</th>
                  <th className="text-right px-4 py-2">THREAT_DEL</th>
                  <th className="text-right px-4 py-2">YIELD_RD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111]">
                {roundsData.length > 0 ? (
                  roundsData.slice(0, 15).map((r: any, i: number) => {
                    const map = r.map_name || r.map || "S_UNKNOWN";
                    const outcome = r.outcome || r.status || "MIA";
                    const val = r.loot_value || r.netValue || 0;
                    const kills = r.total_kills || r.kills || 0;
                    return (
                      <tr
                        key={i}
                        className="hover:bg-[#39FF14]/5 transition-colors border-none group cursor-cell h-8"
                      >
                        <td className="px-4 py-1 text-white font-black group-hover:text-[#39FF14]">
                          {map}
                        </td>
                        <td
                          className={`px-4 py-1 font-black ${outcome === "extracted" || outcome === "SUCCESS" ? "text-[#39FF14]" : "text-[#FF073A]"}`}
                        >
                          {outcome}
                        </td>
                        <td className="px-4 py-1 text-right text-[#71717A]">
                          {kills}
                        </td>
                        <td className="px-4 py-1 text-right text-[#FFB800] font-black">
                          ${val.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-12 text-center text-[#222] font-black tracking-[0.5em]"
                    >
                      SYSTEM_IDLE: NO_LOGS_DETECTED
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
