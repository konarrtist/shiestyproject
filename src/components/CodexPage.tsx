import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, Crosshair, Database, Coins } from "lucide-react";

/* ───────────────────────────────────────────
   SCHEMA-ALIGNED TYPE DEFINITIONS
   ─────────────────────────────────────────── */
interface CodexItemStats {
  magazineSize?: number;
  ammoType?: string;
}

interface CodexItem {
  itemID: string;
  itemName: string;
  itemRarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";
  vendorCost: number;
  stats?: CodexItemStats;
  image?: string;
  description?: string;
}

/* ───────────────────────────────────────────
   RAID THEORY LIVE DATA ENDPOINT
   ─────────────────────────────────────────── */
const RAIDTHEORY_ITEMS_URL =
  "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/data/items.json";

const getItemImageUrl = (itemID: string) =>
  `https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/${itemID}.png`;

/* ───────────────────────────────────────────
   RARITY COLOR MAP (schema.json enum aligned)
   ─────────────────────────────────────────── */
const RARITY_COLORS: Record<string, string> = {
  Common: "#9e9e9e",
  Uncommon: "#4caf50",
  Rare: "#2196f3",
  Epic: "#9c27b0",
  Legendary: "#ff9800",
};

const RARITY_BORDER_CLASSES: Record<string, string> = {
  Common: "border-[#333]",
  Uncommon: "border-[#4caf50]/40",
  Rare: "border-[#2196f3]/50",
  Epic: "border-[#9c27b0]/50",
  Legendary: "border-[#ff9800]/60",
};

/* ───────────────────────────────────────────
   NORMALIZATION: Map raw RaidTheory JSON to schema
   ─────────────────────────────────────────── */
function normalizeItems(raw: any[]): CodexItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): CodexItem | null => {
      const id = item.itemID || item.id || item.ItemID || item._id;
      if (!id) return null;

      return {
        itemID: String(id),
        itemName: item.itemName || item.name || item.Name || "Unknown Item",
        itemRarity: normalizeRarity(
          item.itemRarity || item.rarity || item.Rarity,
        ),
        vendorCost:
          item.vendorCost || item.VendorCost || item.value || item.Value || 0,
        stats: {
          magazineSize:
            item.stats?.magazineSize ??
            item.magazineSize ??
            item.magazine ??
            undefined,
          ammoType:
            item.stats?.ammoType ?? item.ammoType ?? item.ammo ?? undefined,
        },
        description: item.description || item.Description || undefined,
      };
    })
    .filter(Boolean) as CodexItem[];
}

function normalizeRarity(raw?: string): CodexItem["itemRarity"] {
  const r = String(raw || "Common").trim();
  const map: Record<string, CodexItem["itemRarity"]> = {
    common: "Common",
    uncommon: "Uncommon",
    rare: "Rare",
    epic: "Epic",
    legendary: "Legendary",
    exotic: "Legendary",
    "high-end": "Legendary",
  };
  return map[r.toLowerCase()] || "Common";
}

/* ───────────────────────────────────────────
   SINGLE CODEX CARD
   ─────────────────────────────────────────── */
function CodexCard({ item }: { item: CodexItem }) {
  const rarityColor = RARITY_COLORS[item.itemRarity] || "#9e9e9e";
  const borderClass = RARITY_BORDER_CLASSES[item.itemRarity] || "border-[#333]";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.015 }}
      transition={{ duration: 0.2 }}
      className={`raider-box relative flex flex-col bg-[#0A0A0C]/80 backdrop-blur-md ${borderClass} border hover:border-[#39FF14] hover:shadow-[0_0_20px_rgba(57,255,20,0.12)] transition-all group overflow-hidden`}
      style={{ "--corner-color": rarityColor } as React.CSSProperties}
    >
      {/* Scanline overlay */}
      <div className="scanline opacity-5 pointer-events-none" />

      {/* Rarity Badge */}
      <div className="absolute top-2 right-2 z-20">
        <span
          className="px-2 py-0.5 text-[8px] font-black uppercase tracking-widest font-data border"
          style={{
            color: rarityColor,
            borderColor: `${rarityColor}40`,
            backgroundColor: `${rarityColor}10`,
          }}
        >
          {item.itemRarity}
        </span>
      </div>

      {/* Image Container */}
      <div className="relative w-full aspect-square bg-black border-b border-[#1a1a1a] flex items-center justify-center p-6 overflow-hidden">
        {/* Tactical grid background */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(#39FF14 1px, transparent 1px), linear-gradient(90deg, #39FF14 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        <img
          src={getItemImageUrl(item.itemID)}
          alt={item.itemName}
          className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(57,255,20,0.15)] relative z-10 transition-transform duration-300 group-hover:scale-110"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src =
              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='%23333'%3E%3Crect width='64' height='64'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23555' font-size='8' font-family='monospace'%3ENO IMAGE%3C/text%3E%3C/svg%3E";
          }}
        />

        {/* Rarity strip at bottom of image */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px]"
          style={{
            backgroundColor: rarityColor,
            boxShadow: `0 0 8px ${rarityColor}`,
          }}
        />
      </div>

      {/* Info Section */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        {/* Item ID */}
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-data text-[#71717A] uppercase tracking-widest truncate max-w-[70%]">
            {item.itemID}
          </span>
          <Crosshair className="w-3 h-3 text-[#333] group-hover:text-[#39FF14]/50 transition-colors" />
        </div>

        {/* Item Name */}
        <h3 className="text-[11px] font-black text-white uppercase tracking-wide leading-tight truncate font-data group-hover:text-[#39FF14] transition-colors">
          {item.itemName}
        </h3>

        {/* Divider */}
        <div className="h-px bg-[#1a1a1a] my-1" />

        {/* Stats from schema.json */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[9px] font-data uppercase">
            <span className="text-[#71717A]">Magazine Size</span>
            <span className="text-white font-black">
              {item.stats?.magazineSize ?? "N/A"}
            </span>
          </div>
          <div className="flex justify-between text-[9px] font-data uppercase">
            <span className="text-[#71717A]">Ammo Type</span>
            <span className="text-white font-black">
              {item.stats?.ammoType ?? "N/A"}
            </span>
          </div>
        </div>

        {/* Vendor Cost (Raider Dollars) */}
        <div className="flex items-end justify-between mt-auto pt-2 border-t border-[#1a1a1a]">
          <div className="flex flex-col">
            <span className="text-[7px] font-data text-[#71717A] uppercase tracking-widest mb-0.5">
              Vendor Cost
            </span>
            <span className="text-sm font-black text-[#FFB800] font-data flex items-center gap-1">
              <Coins className="w-3 h-3 text-[#FFB800]" />
              {item.vendorCost.toLocaleString()}
              <span className="text-[8px] text-[#71717A]">$</span>
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ───────────────────────────────────────────
   MAIN CODEX PAGE
   ─────────────────────────────────────────── */
export default function CodexPage() {
  const [items, setItems] = useState<CodexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRarity, setFilterRarity] = useState<string>("all");
  const [sortMode, setSortMode] = useState<
    "cost-desc" | "cost-asc" | "name" | "rarity"
  >("cost-desc");

  /* Fetch live RaidTheory data */
  useEffect(() => {
    let cancelled = false;

    async function fetchItems() {
      try {
        setLoading(true);
        const res = await fetch(RAIDTHEORY_ITEMS_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (cancelled) return;

        const rawItems: any[] = Array.isArray(data)
          ? data
          : data.items || data.data || Object.values(data);
        const normalized = normalizeItems(rawItems);

        setItems(normalized);
        setError(null);
      } catch (err: any) {
        console.error("[CodexPage] Failed to fetch RaidTheory items:", err);
        if (!cancelled) {
          setError(
            "UPLINK_FAILURE: Unable to sync with RaidTheory data repository.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchItems();
  }, []);

  /* Derived filtered + sorted items */
  const displayedItems = useMemo(() => {
    let result = [...items];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (i) =>
          i.itemName.toLowerCase().includes(q) ||
          i.itemID.toLowerCase().includes(q),
      );
    }

    if (filterRarity !== "all") {
      result = result.filter(
        (i) => i.itemRarity.toLowerCase() === filterRarity.toLowerCase(),
      );
    }

    const rarityWeight: Record<string, number> = {
      Common: 1,
      Uncommon: 2,
      Rare: 3,
      Epic: 4,
      Legendary: 5,
    };
    switch (sortMode) {
      case "cost-desc":
        result.sort((a, b) => b.vendorCost - a.vendorCost);
        break;
      case "cost-asc":
        result.sort((a, b) => a.vendorCost - b.vendorCost);
        break;
      case "name":
        result.sort((a, b) => a.itemName.localeCompare(b.itemName));
        break;
      case "rarity":
        result.sort(
          (a, b) =>
            (rarityWeight[b.itemRarity] || 0) -
            (rarityWeight[a.itemRarity] || 0),
        );
        break;
    }

    return result;
  }, [items, searchQuery, filterRarity, sortMode]);

  const rarityOptions = [
    "all",
    "Common",
    "Uncommon",
    "Rare",
    "Epic",
    "Legendary",
  ];

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-14 h-14 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mb-6" />
        <p className="text-[#39FF14] text-[10px] font-black uppercase tracking-[0.4em] animate-pulse font-data">
          Decrypting RaidTheory Codex...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-16 h-16 mb-4 border border-[#FF073A]/30 flex items-center justify-center raider-box">
          <Database className="w-8 h-8 text-[#FF073A]" />
        </div>
        <p className="text-[#FF073A] text-[10px] font-black uppercase tracking-[0.3em] mb-2 font-data">
          UPLINK_FAULT
        </p>
        <p className="text-white/60 text-[10px] max-w-sm font-data leading-relaxed">
          {error}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 px-6 py-2 bg-[#FF073A]/10 border border-[#FF073A]/30 text-[#FF073A] text-[10px] font-black uppercase tracking-widest hover:bg-[#FF073A]/20 transition-colors font-data"
        >
          Re-establish Uplink
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 mt-8 pb-12 space-y-6">
      {/* ── HEADER ── */}
      <div className="border-b border-[#222] pb-6">
        <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-white font-data italic">
          SHiESTY CODEX <span className="text-[#39FF14]">//</span> TOP SECRET
        </h1>
        <p className="text-[10px] text-[#71717A] font-data uppercase tracking-[0.4em] mt-2">
          RaidTheory Schema-Validated Intelligence Feed —{" "}
          {items.length.toLocaleString()} Items Catalogued
        </p>
      </div>

      {/* ── CONTROL BAR ── */}
      <div className="raider-box p-4 bg-[#080808] border border-[#222] flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <div className="scanline opacity-[0.03] pointer-events-none" />

        {/* Search */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <Search className="w-4 h-4 text-[#39FF14]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="QUERY_DATABASE..."
            className="bg-transparent border-b border-[#222] text-[11px] text-white outline-none focus:border-[#39FF14] pb-1 w-full lg:w-64 font-data placeholder:text-[#333]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-3 h-3 text-[#71717A]" />
            <select
              value={filterRarity}
              onChange={(e) => setFilterRarity(e.target.value)}
              className="bg-black border border-[#222] text-[10px] text-white px-3 py-1.5 font-data uppercase tracking-wider outline-none focus:border-[#39FF14] appearance-none cursor-pointer"
            >
              {rarityOptions.map((r) => (
                <option key={r} value={r}>
                  {r === "all" ? "ALL TIERS" : r.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as any)}
            className="bg-black border border-[#222] text-[10px] text-[#71717A] px-3 py-1.5 font-data uppercase tracking-wider outline-none focus:border-[#39FF14] appearance-none cursor-pointer hover:text-[#39FF14] transition-colors"
          >
            <option value="cost-desc">COST: HIGH &rarr; LOW</option>
            <option value="cost-asc">COST: LOW &rarr; HIGH</option>
            <option value="name">NAME: A &rarr; Z</option>
            <option value="rarity">RARITY: LEGENDARY &rarr; COMMON</option>
          </select>
        </div>
      </div>

      {/* ── RESULTS COUNT ── */}
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-data text-[#444] uppercase tracking-widest">
          Displaying {displayedItems.length.toLocaleString()} of{" "}
          {items.length.toLocaleString()} Records
        </span>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-[#39FF14] animate-pulse" />
          <span className="text-[8px] font-data text-[#39FF14] uppercase tracking-widest">
            Feed Active
          </span>
        </div>
      </div>

      {/* ── GRID ── */}
      {displayedItems.length === 0 ? (
        <div className="py-24 text-center border border-dashed border-[#222] bg-[#050505]">
          <Crosshair className="w-10 h-10 text-[#333] mx-auto mb-4" />
          <p className="text-[#444] text-[10px] font-black uppercase tracking-[0.3em] font-data">
            No Matches in Current Sector
          </p>
          <p className="text-[#333] text-[9px] font-data mt-2 uppercase">
            Adjust filter parameters and retry
          </p>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3"
        >
          <AnimatePresence mode="popLayout">
            {displayedItems.map((item) => (
              <CodexCard key={item.itemID} item={item} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ── FOOTER ── */}
      <div className="border-t border-[#1a1a1a] pt-4 mt-8">
        <p className="text-[8px] font-data text-[#222] uppercase tracking-[0.3em] text-center">
          SHiESTY CODEX v1.0 // RAID THEORY SCHEMA INTEGRATION // ALL PRICES IN
          RAIDER DOLLARS ($)
        </p>
      </div>
    </div>
  );
}
