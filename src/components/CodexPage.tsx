import { useEffect, useState, useMemo } from "react";
import SectionNav from "./ui/SectionNav";
import { fetchStats } from "../lib/api";
import { usePlayer } from "../context/PlayerContext";
import {
  Book,
  Crosshair,
  TrendingUp,
  Skull,
  Timer,
  Briefcase,
  ChevronRight,
  Activity,
  Map,
  Monitor,
  LayoutDashboard,
  Swords,
  Target,
  Shield,
  HeartPulse,
  Zap,
  Database,
  Search,
  Filter,
  Info,
  Box,
  Cpu,
  Flame,
  Wind,
  Droplets,
  Globe,
  CircleDollarSign,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchArcItems, fetchArcBots, fetchArcMaps } from "../services/arcData";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";

function formatMoney(num: any) {
  if (num === null || num === undefined) return "$0";
  const val = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(val)) return "$0";
  if (val >= 1000000) return "$" + (val / 1000000).toFixed(1) + "M";
  if (val >= 1000) return "$" + (val / 1000).toFixed(1) + "K";
  return "$" + val.toLocaleString();
}

function parseNum(val: any) {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const numMatch = val.match(/(\d+(?:[.,]\d+)?)/);
    if (numMatch) return parseFloat(numMatch[1].replace(/,/g, ""));
  }
  return 0;
}

const ProgressBar = ({
  label,
  value,
  max,
  color = "#39FF14",
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  return (
    <div className="space-y-1 w-full">
      <div className="flex justify-between text-[10px] uppercase font-data tracking-widest">
        <span className="text-[#71717A]">{label}</span>
        <span className="text-white font-black">
          {value.toLocaleString()}
          <span className="text-[#444] ml-1">/ {max.toLocaleString()}</span>
        </span>
      </div>
      <div className="h-1.5 bg-[#111] border border-[#222] relative overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full relative"
          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}33` }}
        />
      </div>
    </div>
  );
};

export default function CodexPage() {
  const { stats, isLoading: loading } = usePlayer();
  const [activeCategory, setActiveCategory] = useState(() => {
    return localStorage.getItem("shiesty_codex_category") || "overview";
  });

  useEffect(() => {
    localStorage.setItem("shiesty_codex_category", activeCategory);
  }, [activeCategory]);

  const shiestyMasterData = {
    profile: {
      handle: "SHiESTY",
      rank: "75 (MAX)",
      totalXp: 17703307,
      netProfit: 26600000,
      coins: 2255556,
    },
    combat: {
      playerKills: 131,
      arcKills: 5786,
      containers: 20151,
      extractRate: 58.6,
      efficiency: "1.3K / MIN",
      timeTopside: "351H 32M",
      maxYield: 141305,
      kd: "0.20",
      weapons: [
        { name: "Wolfpack", kills: 1422 },
        { name: "Bobcat II", kills: 894 },
        { name: "Il Toro I", kills: 562 },
        { name: "SR-21", kills: 341 },
        { name: "Melt", kills: 128 },
      ],
      mapPerformance: [
        {
          name: "The Dam",
          total_raids: 542,
          survival_rate: 62.4,
          total_profit: 8400000,
          avg_time: "14:22",
        },
        {
          name: "Stella Montis",
          total_raids: 418,
          survival_rate: 54.1,
          total_profit: 6200000,
          avg_time: "12:15",
        },
        {
          name: "The Blue Gate",
          total_raids: 284,
          survival_rate: 48.9,
          total_profit: 4100000,
          avg_time: "16:40",
        },
      ],
    },
  };

  const {
    raidHistory = [],
    machineCodex = {},
    combatMetrics = {},
    profileData = {},
  } = stats || {};

  const metrics = useMemo(() => {
    let extracted = 0;
    let died = 0;
    let arcEnemies = 0;
    let netProfit = 0;
    let playerKills = 0;
    let containersLooted = 0;
    let timeTopsideSeconds = 0;
    let mapData: Record<string, any> = {};

    const isShiesty =
      profileData.username === "KonArtist" ||
      profileData.username === "SHiESTY";

    raidHistory.forEach((r: any) => {
      const isExtraction =
        r.outcome === "extracted" ||
        r.outcome === "SUCCESS" ||
        r.outcome === "survived";
      if (isExtraction) extracted++;
      else died++;

      const val = r.netValue || r.rdValue || 0;
      netProfit += val;
      arcEnemies += r.botKills || r.arcKills || 0;
      playerKills += r.raiderKills || r.playerKills || 0;
      containersLooted += r.containersLooted || 0;

      if (typeof r.duration === "number") {
        timeTopsideSeconds += r.duration;
      }

      const mName = r.mapName || r.map || "Unknown";
      if (!mapData[mName])
        mapData[mName] = { raids: 0, extracted: 0, time: 0, profit: 0 };
      mapData[mName].raids++;
      if (isExtraction) mapData[mName].extracted++;
      mapData[mName].profit += val;
    });

    const totalRaidsCount = combatMetrics.totalRaids || raidHistory.length;
    const survivalRate =
      combatMetrics.survivalRate ??
      (totalRaidsCount > 0
        ? ((extracted / totalRaidsCount) * 100).toFixed(1)
        : 0);

    const hours = Math.floor(timeTopsideSeconds / 3600);
    const minutes = Math.floor((timeTopsideSeconds % 3600) / 60);

    const mapArray =
      isShiesty && shiestyMasterData.combat.mapPerformance
        ? shiestyMasterData.combat.mapPerformance.map((m) => ({
            name: m.name,
            raids: m.total_raids,
            survivalRate: m.survival_rate,
            avgTime: m.avg_time,
            netIncome: m.total_profit,
          }))
        : combatMetrics?.mapPerformance?.length
          ? combatMetrics.mapPerformance.map((m: any) => ({
              name: m.name || m.map_name || "Unknown",
              raids: m.total_raids || 0,
              survivalRate: m.survival_rate || 0,
              avgTime: m.avg_time || "N/A",
              netIncome: m.total_profit || 0,
            }))
          : Object.keys(mapData)
              .map((k) => ({
                name: k,
                raids: mapData[k].raids,
                survivalRate:
                  mapData[k].raids > 0
                    ? ((mapData[k].extracted / mapData[k].raids) * 100).toFixed(
                        1,
                      )
                    : 0,
                netIncome: mapData[k].profit,
              }))
              .sort((a, b) => b.raids - a.raids);

    if (isShiesty && shiestyMasterData.combat) {
      return {
        totalRaids: 1609,
        extracted: 943,
        died: 666,
        survivalRate: shiestyMasterData.combat.extractRate,
        arcEnemies: shiestyMasterData.combat.arcKills,
        totalValueExtracted: 54600000,
        netProfit: shiestyMasterData.profile.netProfit,
        playerKills: shiestyMasterData.combat.playerKills,
        containersLooted: shiestyMasterData.combat.containers,
        timeFormatted: shiestyMasterData.combat.timeTopside,
        mapData: mapArray,
      };
    }

    return {
      totalRaids:
        combatMetrics.total_raids ||
        combatMetrics.totalRaids ||
        totalRaidsCount,
      extracted:
        combatMetrics.sessions_survived ||
        combatMetrics.extractedCount ||
        extracted,
      died: combatMetrics.death_count || died,
      survivalRate: combatMetrics.survival_rate || survivalRate,
      arcEnemies:
        combatMetrics.arc_destroyed || combatMetrics.arcDestroyed || arcEnemies,
      totalValueExtracted:
        combatMetrics.total_profit || combatMetrics.totalProfit || netProfit,
      netProfit:
        combatMetrics.total_profit || combatMetrics.totalProfit || netProfit,
      playerKills:
        combatMetrics.pvp_kills || combatMetrics.pvpKills || playerKills,
      containersLooted:
        combatMetrics.containers_looted ||
        combatMetrics.containersLooted ||
        containersLooted,
      timeFormatted: combatMetrics.time_topside || `${hours}h ${minutes}m`,
      mapData: mapArray,
    };
  }, [raidHistory, combatMetrics, profileData]);

  const valueHistoryData = useMemo(() => {
    return raidHistory
      .slice(0, 50)
      .reverse()
      .map((r, i) => ({
        index: i + 1,
        Value: r.netValue || r.rdValue || 0,
      }));
  }, [raidHistory]);

  const enemyChartData = useMemo(() => {
    const data: any[] = [];
    if (machineCodex) {
      Object.values(machineCodex).forEach((category: any) => {
        if (category && typeof category === "object") {
          Object.entries(category).forEach(([name, count]: [string, any]) => {
            if (count > 0) data.push({ name, count: count as number });
          });
        }
      });
    }
    return data.sort((a, b) => b.count - a.count).slice(0, 10);
  }, [machineCodex]);

  const weaponChartData = useMemo(() => {
    const isShiesty =
      profileData.username === "KonArtist" ||
      profileData.username === "SHiESTY";
    if (isShiesty && shiestyMasterData.combat.weapons.length > 0)
      return shiestyMasterData.combat.weapons;

    const data: any[] = [];
    if (combatMetrics && combatMetrics.weapons) {
      Object.entries(combatMetrics.weapons).forEach(
        ([name, stats]: [string, any]) => {
          if (stats && stats.kills > 0) {
            data.push({ name, kills: stats.kills as number });
          }
        },
      );
    }
    return data.sort((a, b) => b.kills - a.kills).slice(0, 10);
  }, [combatMetrics, profileData]);

  const categories = [
    { id: "overview", label: "OVERVIEW", icon: LayoutDashboard },
    { id: "pvp", label: "PLAYER vs PLAYER", icon: Swords, color: "#FF073A" },
    { id: "arc", label: "PLAYER vs ARC", icon: Target, color: "#39FF14" },
    { id: "armory", label: "ARMORY", icon: Crosshair },
    { id: "threats", label: "THREATS", icon: Skull },
    { id: "maps", label: "GEOLOGY", icon: Globe },
  ];

  const [armoryData, setArmoryData] = useState<any[]>([]);
  const [mapsData, setMapsData] = useState<any[]>([]);
  const [mapsLoading, setMapsLoading] = useState(false);
  const [armoryLoading, setArmoryLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [armoryCategory, setArmoryCategory] = useState("all");

  useEffect(() => {
    if (activeCategory === "armory" && armoryData.length === 0) {
      setArmoryLoading(true);
      fetchArcItems().then((data) => {
        setArmoryData(data || []);
        setArmoryLoading(false);
      });
    }
    if (activeCategory === "maps" && mapsData.length === 0) {
      setMapsLoading(true);
      fetchArcMaps().then((data) => {
        setMapsData(data || []);
        setMapsLoading(false);
      });
    }
  }, [activeCategory]);

  const filteredItems = useMemo(() => {
    return armoryData.filter((item) => {
      const matchesSearch =
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat =
        armoryCategory === "all" ||
        item.type?.toLowerCase() === armoryCategory.toLowerCase() ||
        item.category?.toLowerCase() === armoryCategory.toLowerCase();
      return matchesSearch && matchesCat;
    });
  }, [armoryData, searchTerm, armoryCategory]);

  const getWikiIcon = (name: string) => {
    if (!name)
      return "https://cdn.metaforge.app/arc-raiders/icons/item-placeholder.webp";
    const cleanName = name.replace(/ /g, "_");
    return `https://arcraiders.wiki/wiki/Special:FilePath/${cleanName}.png`;
  };

  if (loading)
    return (
      <div className="py-24 text-center text-[#39FF14] font-data animate-pulse uppercase tracking-[0.5em]">
        LOADING SYNDICATE STATS...
      </div>
    );

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 mt-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* SIDEBAR NAVIGATION */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="sticky top-24 space-y-2">
            <div className="raider-box p-4 bg-black/40 border border-[#222] mb-6">
              <h3 className="text-[10px] font-black text-[#71717A] mb-4 uppercase tracking-[0.2em] border-b border-[#222] pb-2">
                STAT_MODULES
              </h3>
              <div className="space-y-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-[11px] font-black tracking-widest transition-all uppercase border-l-2 ${
                      activeCategory === cat.id
                        ? "border-[#39FF14] text-[#39FF14] bg-[#39FF14]/5"
                        : "border-transparent text-[#71717A] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <cat.icon
                      className={`w-4 h-4 ${activeCategory === cat.id ? "text-[#39FF14]" : "text-current"}`}
                    />
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="raider-box p-4 bg-[#0A0A0C] border border-[#FF073A]/20">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-3 h-3 text-[#FF073A]" />
                <span className="text-[9px] font-black text-[#FF073A] uppercase">
                  LIVE_LINK_HEALTH
                </span>
              </div>
              <div className="h-1 bg-black overflow-hidden">
                <motion.div
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-1/2 h-full bg-[#FF073A]"
                />
              </div>
              <p className="text-[7px] text-[#444] mt-2 font-data uppercase">
                ENCRYPTED_RELAY: STABLE
              </p>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {activeCategory === "overview" && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="raider-box p-8 bg-[#080808] relative overflow-hidden flex flex-col justify-center min-h-[300px]">
                      <div className="scanline" />
                      <div className="relative z-10">
                        <h2 className="text-4xl font-black text-white uppercase tracking-tighter mb-2 italic">
                          DASHBOARD_VITAL
                        </h2>
                        <p className="text-[10px] text-[#39FF14] font-data tracking-[0.5em] uppercase mb-8">
                          Consolidated Operative Telemetry
                        </p>
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <p className="text-[9px] text-[#71717A] uppercase mb-1 font-black">
                              Raids Completed
                            </p>
                            <p className="text-2xl font-black text-white font-data">
                              {metrics.totalRaids.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#71717A] uppercase mb-1 font-black">
                              Net Income
                            </p>
                            <p className="text-2xl font-black text-[#39FF14] font-data">
                              ${metrics.netProfit.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="raider-box p-6 bg-[#050505] border-l-4 border-l-[#FFB800]">
                        <Target className="w-5 h-5 text-[#FFB800] mb-2" />
                        <p className="text-[9px] text-[#71717A] uppercase font-black">
                          Demon Streak
                        </p>
                        <p className="text-xl font-black text-white">
                          {stats?.combatMetrics?.demonStreak || 0}
                        </p>
                      </div>
                      <div className="raider-box p-6 bg-[#050505] border-l-4 border-l-[#FF073A]">
                        <Skull className="w-5 h-5 text-[#FF073A] mb-2" />
                        <p className="text-[9px] text-[#71717A] uppercase font-black">
                          Total Deaths
                        </p>
                        <p className="text-xl font-black text-white">
                          {metrics.died}
                        </p>
                      </div>
                      <div className="raider-box p-6 bg-[#050505] border-l-4 border-l-[#39FF14]">
                        <TrendingUp className="w-5 h-5 text-[#39FF14] mb-2" />
                        <p className="text-[9px] text-[#71717A] uppercase font-black">
                          Extraction Rate
                        </p>
                        <p className="text-xl font-black text-white">
                          {metrics.survivalRate}%
                        </p>
                      </div>
                      <div className="raider-box p-6 bg-[#050505] border-l-4 border-l-[#00D1FF]">
                        <Timer className="w-5 h-5 text-[#00D1FF] mb-2" />
                        <p className="text-[9px] text-[#71717A] uppercase font-black">
                          Time Topside
                        </p>
                        <p className="text-xl font-black text-white whitespace-nowrap">
                          {metrics.timeFormatted}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="raider-box p-8 bg-[#020202] border border-[#1a1a1a]">
                    <h3 className="text-[10px] font-black text-[#71717A] uppercase tracking-[0.4em] mb-8 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" /> HISTORICAL VALUE TRENDS
                    </h3>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={valueHistoryData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#222"
                            vertical={false}
                          />
                          <XAxis dataKey="index" hide />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#444", fontSize: 10 }}
                            tickFormatter={(v) => formatMoney(v)}
                          />
                          <ReTooltip
                            contentStyle={{
                              backgroundColor: "#000",
                              border: "1px solid #333",
                              fontSize: "10px",
                            }}
                            itemStyle={{ color: "#39FF14" }}
                            formatter={(value: any) => [
                              formatMoney(value),
                              "YIELD",
                            ]}
                          />
                          <Line
                            type="monotone"
                            dataKey="Value"
                            stroke="#39FF14"
                            strokeWidth={3}
                            dot={false}
                            activeDot={{ r: 6, fill: "#39FF14" }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {activeCategory === "pvp" && (
                <div className="space-y-8">
                  <div className="raider-box p-10 bg-[#080808] border-l-8 border-l-[#FF073A] relative overflow-hidden">
                    <div className="scanline" />
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div>
                        <h2 className="text-5xl font-black text-white tracking-widest italic mb-2">
                          PLAYER_VS_PLAYER
                        </h2>
                        <p className="text-xs text-[#FF073A] font-data tracking-[0.3em] uppercase">
                          Tactical Elimination Summary
                        </p>
                      </div>
                      <Swords className="w-16 h-16 text-[#FF073A] opacity-20" />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-12">
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Total Kills
                        </p>
                        <p className="text-5xl font-black text-[#FF073A] tabular-nums">
                          {metrics.playerKills.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          K/D Ratio
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          {(metrics.playerKills / (metrics.died || 1)).toFixed(
                            2,
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Headshot %
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          14.2
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Accuracy
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          34%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="raider-box p-6 bg-[#0A0A0C]">
                      <h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Swords className="w-4 h-4 text-[#FF073A]" /> WEAPON
                        LETHALITY
                      </h3>
                      <div className="space-y-4">
                        {weaponChartData.slice(0, 5).map((weapon, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-[10px] uppercase font-data">
                              <span className="text-white">{weapon.name}</span>
                              <span className="text-[#FF073A]">
                                {weapon.kills} KILLS
                              </span>
                            </div>
                            <div className="h-1 bg-black border border-[#222]">
                              <div
                                className="h-full bg-[#FF073A]"
                                style={{
                                  width: `${(weapon.kills / weaponChartData[0]?.kills) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="raider-box p-6 bg-[#0A0A0C]">
                      <h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Target className="w-4 h-4 text-[#FF073A]" /> COMBAT
                        EFFICIENCY
                      </h3>
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weaponChartData.slice(0, 5)}>
                            <XAxis dataKey="name" hide />
                            <YAxis hide />
                            <Bar
                              dataKey="kills"
                              fill="#FF073A"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeCategory === "arc" && (
                <div className="space-y-8">
                  <div className="raider-box p-10 bg-[#080808] border-l-8 border-l-[#39FF14] relative overflow-hidden">
                    <div className="scanline" />
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div>
                        <h2 className="text-5xl font-black text-white tracking-widest italic mb-2">
                          PLAYER_VS_ARC
                        </h2>
                        <p className="text-xs text-[#39FF14] font-data tracking-[0.3em] uppercase">
                          Machine Decommissioning Telemetry
                        </p>
                      </div>
                      <Target className="w-16 h-16 text-[#39FF14] opacity-20" />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-12">
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          ARC Kills
                        </p>
                        <p className="text-5xl font-black text-[#39FF14] tabular-nums">
                          {metrics.arcEnemies.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Looted Units
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          {metrics.containersLooted.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Destruction Rate
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          {(
                            metrics.arcEnemies / (metrics.totalRaids || 1)
                          ).toFixed(1)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#71717A] uppercase font-black mb-2">
                          Machine KD
                        </p>
                        <p className="text-5xl font-black text-white tabular-nums">
                          {(metrics.arcEnemies / (metrics.died || 1)).toFixed(
                            0,
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="raider-box p-6 bg-[#0A0A0C]">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#39FF14]" /> MACHINE
                      CODEX STATISTICS
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="space-y-4">
                        {enemyChartData.slice(0, 8).map((enemy, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-[10px] uppercase font-data">
                              <span className="text-white">{enemy.name}</span>
                              <span className="text-[#39FF14]">
                                {enemy.count} DESTROYED
                              </span>
                            </div>
                            <div className="h-1 bg-black border border-[#222]">
                              <div
                                className="h-full bg-[#39FF14]"
                                style={{
                                  width: `${(enemy.count / enemyChartData[0]?.count) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="h-[300px] w-full flex items-center justify-center opacity-40">
                        <div className="relative">
                          <div className="w-40 h-40 border-4 border-[#39FF14]/20 rounded-full animate-ping absolute -inset-0" />
                          <div className="w-40 h-40 border-4 border-[#39FF14]/40 rounded-full animate-pulse flex items-center justify-center">
                            <Skull className="w-16 h-16 text-[#39FF14]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeCategory === "armory" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row gap-4 items-center justify-between border-b border-[#222] pb-6">
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717A]" />
                      <input
                        type="text"
                        placeholder="QUERY_DATABASE..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-black border border-[#39FF14]/20 pl-10 pr-4 py-2 text-xs font-data text-white focus:border-[#39FF14] outline-none transition-all"
                      />
                    </div>
                    <div className="flex gap-2">
                      {["all", "Weapon", "Resource"].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setArmoryCategory(cat)}
                          className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest border transition-all ${armoryCategory === cat ? "bg-[#39FF14] text-black border-[#39FF14]" : "bg-black text-[#71717A] border-[#222] hover:border-[#39FF14]/50"}`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {armoryLoading ? (
                    <div className="py-20 text-center text-[#39FF14] font-data animate-pulse">
                      DOWNLOADING_DATA_PACKETS...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="raider-box p-4 bg-[#080808] hover:border-[#39FF14] transition-all flex gap-4"
                        >
                          <div className="w-12 h-12 bg-black border border-[#222] shrink-0 p-1">
                            <img
                              src={item.icon || getWikiIcon(item.name)}
                              className="w-full h-full object-contain"
                              alt=""
                              onError={(e) =>
                                (e.currentTarget.src =
                                  "https://cdn.metaforge.app/arc-raiders/icons/item-placeholder.webp")
                              }
                            />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-white uppercase">
                              {item.name}
                            </h4>
                            <p className="text-[10px] text-[#444] font-data uppercase">
                              {item.type || "ITEM"}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeCategory === "threats" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {enemyChartData.map((enemy, i) => (
                      <div
                        key={i}
                        className="raider-box p-6 bg-[#050505] flex items-center justify-between"
                      >
                        <div>
                          <p className="text-[8px] text-[#71717A] uppercase font-data">
                            UNITS_TERMINATED
                          </p>
                          <h4 className="text-xl font-black text-white uppercase">
                            {enemy.name}
                          </h4>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-[#FF073A]">
                            {enemy.count}
                          </p>
                          <p className="text-[7px] text-[#444] uppercase font-data tracking-widest">
                            THREAT_DELISTED
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeCategory === "maps" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {metrics.mapData.map((map: any, i: number) => (
                    <div
                      key={i}
                      className="raider-box p-6 bg-[#0A0A0C] border-l-4 border-l-[#00D1FF]"
                    >
                      <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-4">
                        {map.name}
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-[8px] text-[#444] uppercase">
                            Raids
                          </p>
                          <p className="text-lg font-black text-white">
                            {map.raids}
                          </p>
                        </div>
                        <div>
                          <p className="text-[8px] text-[#444] uppercase">
                            Success
                          </p>
                          <p className="text-lg font-black text-[#39FF14]">
                            {map.survivalRate}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[8px] text-[#444] uppercase">
                            Earnings
                          </p>
                          <p className="text-lg font-black text-[#FFB800]">
                            ${(map.netIncome || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {/* --- EXTERNAL INTELLIGENCE LINKS --- */}
      <div className="mt-12 pt-8 border-t border-[#222] flex flex-wrap justify-center gap-8 px-4 opacity-50 hover:opacity-100 transition-opacity">
        <a
          href="https://arcraiders.wiki"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 group"
        >
          <Book className="w-4 h-4 text-[#39FF14] group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-black text-white hover:text-[#39FF14] tracking-[0.2em] font-data uppercase">
            ARCRAIDERS.WIKI
          </span>
        </a>
        <a
          href="https://arctracker.io"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 group"
        >
          <Activity className="w-4 h-4 text-[#39FF14] group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-black text-white hover:text-[#39FF14] tracking-[0.2em] font-data uppercase">
            ARCTRACKER.IO
          </span>
        </a>
        <a
          href="https://metaforge.app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 group"
        >
          <TrendingUp className="w-4 h-4 text-[#FFB800] group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-black text-white hover:text-[#FFB800] tracking-[0.2em] font-data uppercase">
            METAFORGE.APP
          </span>
        </a>
        <a
          href="https://ardb.app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 group"
        >
          <Database className="w-4 h-4 text-[#00D1FF] group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-black text-white hover:text-[#00D1FF] tracking-[0.2em] font-data uppercase">
            ARDB.APP
          </span>
        </a>
      </div>
    </div>
  );
}
