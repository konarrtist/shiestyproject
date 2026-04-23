import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  ArrowUpDown,
  Coins,
  Shield,
  Package,
  AlertTriangle,
  Radio,
  Crosshair,
} from "lucide-react";

/* ───────────────────────────────────────────
   RAID THEORY LIVE DATA ENDPOINTS
   ─────────────────────────────────────────── */
const RAIDTHEORY_DATA_URL =
  "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/items/all_items.json";

const getItemIconUrl = (itemID: string) =>
  `https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/${itemID}.png`;

/* ───────────────────────────────────────────
   TYPE DEFINITIONS
   ─────────────────────────────────────────── */
export interface RaidTheoryItem {
  id?: string;
  ItemID?: string;
  itemID?: string;
  name?: string;
  Name?: string;
  value?: number;
  Value?: number;
  vendorCost?: number;
  VendorCost?: number;
  type?: string;
  Type?: string;
  Category?: string;
  category?: string;
  rarity?: string;
  Rarity?: string;
  description?: string;
  Description?: string;
  weight?: number;
  Weight?: number;
  tradeable?: boolean;
  Tradeable?: boolean;
}

export interface TradingCardProps {
  item: RaidTheoryItem;
  mode?: "have" | "want";
  listingPrice?: number;
  quantity?: number;
  onTrade?: (item: RaidTheoryItem) => void;
}

/* ───────────────────────────────────────────
   UTILITY HELPERS
   ─────────────────────────────────────────── */
const getId = (item: RaidTheoryItem) =>
  item.id || item.ItemID || item.itemID || "unknown";

const getName = (item: RaidTheoryItem) =>
  item.name || item.Name || "Unknown Item";

const getValue = (item: RaidTheoryItem) =>
  item.vendorCost || item.VendorCost || item.value || item.Value || 0;

const getRarity = (item: RaidTheoryItem) =>
  (item.rarity || item.Rarity || "Common").toLowerCase();

const getType = (item: RaidTheoryItem) =>
  item.type || item.Type || item.Category || item.category || "Item";

const getRarityColor = (rarity: string) => {
  switch (rarity.toLowerCase()) {
    case "common":
      return "#9e9e9e";
    case "uncommon":
      return "#4caf50";
    case "rare":
      return "#2196f3";
    case "epic":
      return "#9c27b0";
    case "legendary":
      return "#ff9800";
    case "exotic":
    case "high-end":
      return "#ffd700";
    default:
      return "#9e9e9e";
  }
};

const getRarityBorderClass = (rarity: string) => {
  switch (rarity.toLowerCase()) {
    case "common":
      return "border-[#333]";
    case "uncommon":
      return "border-[#4caf50]/40";
    case "rare":
      return "border-[#2196f3]/50";
    case "epic":
      return "border-[#9c27b0]/50";
    case "legendary":
      return "border-[#ff9800]/60";
    case "exotic":
    case "high-end":
      return "border-[#ffd700]/70";
    default:
      return "border-[#333]";
  }
};

/* ───────────────────────────────────────────
   SINGLE TRADING CARD
   ─────────────────────────────────────────── */
export function MarketplaceTradingCard({
  item,
  mode = "have",
  listingPrice,
  quantity = 1,
  onTrade,
}: TradingCardProps) {
  const itemId = getId(item);
  const itemName = getName(item);
  const baseValue = getValue(item);
  const rarity = getRarity(item);
  const itemType = getType(item);
  const tradeValue = listingPrice ?? baseValue;
  const iconUrl = getItemIconUrl(itemId);

  const isWant = mode === "want";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.015 }}
      transition={{ duration: 0.2 }}
      className={`raider-box relative flex flex-col bg-[#0A0A0C] ${getRarityBorderClass(rarity)} border hover:border-[#39FF14]/70 hover:shadow-[0_0_20px_rgba(57,255,20,0.08)] transition-all group cursor-pointer overflow-hidden`}
      style={
        { "--corner-color": getRarityColor(rarity) } as React.CSSProperties
      }
      onClick={() => onTrade?.(item)}
    >
      {/* Scanline overlay */}
      <div className="scanline opacity-5 pointer-events-none" />

      {/* Mode Badge */}
      <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
        <span
          className={`px-2 py-0.5 text-[8px] font-black uppercase tracking-widest font-data border ${
            isWant
              ? "border-[#FF073A]/40 text-[#FF073A] bg-[#FF073A]/10"
              : "border-[#39FF14]/40 text-[#39FF14] bg-[#39FF14]/10"
          }`}
        >
          {isWant ? "WANTED" : "AVAILABLE"}
        </span>
        {quantity > 1 && (
          <span className="px-1.5 py-0.5 text-[8px] font-black text-black bg-[#FFB800] font-data">
            x{quantity}
          </span>
        )}
      </div>

      {/* Image Container */}
      <div className="relative w-full aspect-square bg-black border-b border-[#1a1a1a] flex items-center justify-center p-4 overflow-hidden">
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
          src={iconUrl}
          alt={itemName}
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
            backgroundColor: getRarityColor(rarity),
            boxShadow: `0 0 8px ${getRarityColor(rarity)}`,
          }}
        />
      </div>

      {/* Info Section */}
      <div className="p-3 flex flex-col gap-2 flex-1">
        {/* Item Type */}
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-data text-[#71717A] uppercase tracking-widest truncate max-w-[70%]">
            {itemType}
          </span>
          <Crosshair className="w-3 h-3 text-[#333] group-hover:text-[#39FF14]/50 transition-colors" />
        </div>

        {/* Item Name */}
        <h3 className="text-[11px] font-black text-white uppercase tracking-wide leading-tight truncate font-data group-hover:text-[#39FF14] transition-colors">
          {itemName}
        </h3>

        {/* Divider */}
        <div className="h-px bg-[#1a1a1a] my-1" />

        {/* Trade Value */}
        <div className="flex items-end justify-between mt-auto">
          <div className="flex flex-col">
            <span className="text-[7px] font-data text-[#71717A] uppercase tracking-widest mb-0.5">
              Trade Value
            </span>
            <span className="text-sm font-black text-[#FFB800] font-data flex items-center gap-1">
              <Coins className="w-3 h-3 text-[#FFB800]" />
              {tradeValue.toLocaleString()}
              <span className="text-[8px] text-[#71717A]">$</span>
            </span>
          </div>

          {/* Floor Price indicator */}
          {listingPrice && listingPrice !== baseValue && baseValue > 0 && (
            <div className="text-right">
              <span className="text-[7px] font-data text-[#444] uppercase tracking-widest block">
                Floor
              </span>
              <span
                className={`text-[9px] font-black font-data ${
                  listingPrice < baseValue ? "text-[#FF073A]" : "text-[#4caf50]"
                }`}
              >
                {baseValue.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom action strip */}
      <div className="px-3 py-2 bg-[#050505] border-t border-[#1a1a1a] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Radio className="w-2.5 h-2.5 text-[#39FF14] animate-pulse" />
          <span className="text-[7px] font-data text-[#39FF14] uppercase tracking-widest">
            Live
          </span>
        </div>
        <span className="text-[7px] font-data text-[#444] uppercase tracking-widest group-hover:text-[#39FF14] transition-colors">
          {isWant ? "[ SUBMIT OFFER ]" : "[ SECURE TRADE ]"}
        </span>
      </div>
    </motion.div>
  );
}

/* ───────────────────────────────────────────
   MAIN MARKETPLACE HUB
   ─────────────────────────────────────────── */
export default function MarketplaceTradingHub() {
  const [items, setItems] = useState<RaidTheoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRarity, setFilterRarity] = useState<string>("all");
  const [sortMode, setSortMode] = useState<"value-desc" | "value-asc" | "name">(
    "value-desc",
  );
  const [activeMode, setActiveMode] = useState<"all" | "have" | "want">("all");

  /* Fetch live RaidTheory data */
  useEffect(() => {
    let cancelled = false;

    async function fetchItems() {
      try {
        setLoading(true);
        const res = await fetch(RAIDTHEORY_DATA_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (cancelled) return;

        // Normalize array or object values
        const rawItems: RaidTheoryItem[] = Array.isArray(data)
          ? data
          : data.items || data.data || Object.values(data);

        // Filter out items without IDs and sort by value descending
        const validItems = rawItems.filter(
          (i) => getId(i) && getId(i) !== "unknown",
        );
        setItems(validItems);
        setError(null);
      } catch (err: any) {
        console.error("[MarketHub] Failed to fetch RaidTheory items:", err);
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

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((i) => getName(i).toLowerCase().includes(q));
    }

    // Rarity filter
    if (filterRarity !== "all") {
      result = result.filter(
        (i) => getRarity(i) === filterRarity.toLowerCase(),
      );
    }

    // Sort
    switch (sortMode) {
      case "value-desc":
        result.sort((a, b) => getValue(b) - getValue(a));
        break;
      case "value-asc":
        result.sort((a, b) => getValue(a) - getValue(b));
        break;
      case "name":
        result.sort((a, b) => getName(a).localeCompare(getName(b)));
        break;
    }

    return result;
  }, [items, searchQuery, filterRarity, sortMode]);

  /* Mock Have/Want assignments for demo purposes */
  const getItemMode = (
    item: RaidTheoryItem,
    index: number,
  ): "have" | "want" => {
    // Deterministic pseudo-random based on item name length + index
    return (itemNameLength(item) + index) % 3 === 0 ? "want" : "have";
  };

  const itemNameLength = (item: RaidTheoryItem) => getName(item).length;

  const rarityOptions = [
    "all",
    "common",
    "uncommon",
    "rare",
    "epic",
    "legendary",
    "exotic",
  ];

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-14 h-14 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mb-6" />
        <p className="text-[#39FF14] text-[10px] font-black uppercase tracking-[0.4em] animate-pulse font-data">
          Syncing RaidTheory Live Feed...
        </p>
        <p className="text-[#444] text-[9px] font-data mt-2 uppercase tracking-widest">
          {RAIDTHEORY_DATA_URL}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-16 h-16 mb-4 border border-[#FF073A]/30 flex items-center justify-center raider-box">
          <AlertTriangle className="w-8 h-8 text-[#FF073A]" />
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
    <div className="space-y-6 max-w-7xl mx-auto px-4 mt-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222] pb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-black uppercase tracking-widest text-white">
              Trading Hub
            </h1>
            <span className="px-2 py-0.5 bg-[#39FF14]/10 border border-[#39FF14]/30 text-[#39FF14] text-[8px] font-black uppercase tracking-widest font-data">
              Live
            </span>
          </div>
          <p className="text-[10px] text-[#71717A] font-data uppercase tracking-[0.4em] mt-1">
            RaidTheory Direct Feed — {items.length.toLocaleString()} Items
            Indexed
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-2 bg-[#080808] border border-[#222]">
            <Coins className="w-3.5 h-3.5 text-[#FFB800]" />
            <span className="text-[10px] font-black text-[#FFB800] font-data uppercase tracking-widest">
              Raider Dollars
            </span>
            <span className="text-[9px] text-[#71717A] font-data">($)</span>
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="raider-box p-4 bg-[#080808] border border-[#222] flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <div className="scanline opacity-[0.03] pointer-events-none" />

        {/* Search */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <Search className="w-4 h-4 text-[#39FF14]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="FILTER_ITEM_IDENTITY..."
            className="bg-transparent border-b border-[#222] text-[11px] text-white outline-none focus:border-[#39FF14] pb-1 w-full lg:w-64 font-data placeholder:text-[#333]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Rarity Filter */}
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

          {/* Sort */}
          <button
            onClick={() =>
              setSortMode((prev) =>
                prev === "value-desc"
                  ? "value-asc"
                  : prev === "value-asc"
                    ? "name"
                    : "value-desc",
              )
            }
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black border border-[#222] text-[10px] text-[#71717A] font-data uppercase tracking-wider hover:border-[#39FF14] hover:text-[#39FF14] transition-colors"
          >
            <ArrowUpDown className="w-3 h-3" />
            {sortMode === "value-desc" && "Value High"}
            {sortMode === "value-asc" && "Value Low"}
            {sortMode === "name" && "Name A-Z"}
          </button>

          {/* Mode Toggle */}
          <div className="flex border border-[#222] overflow-hidden">
            {(["all", "have", "want"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setActiveMode(m)}
                className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest font-data transition-colors ${
                  activeMode === m
                    ? m === "want"
                      ? "bg-[#FF073A]/10 text-[#FF073A] border-[#FF073A]/30"
                      : m === "have"
                        ? "bg-[#39FF14]/10 text-[#39FF14] border-[#39FF14]/30"
                        : "bg-[#111] text-white"
                    : "text-[#444] hover:text-[#71717A]"
                }`}
              >
                {m === "all" && (
                  <Package className="w-3 h-3 inline-block mr-1" />
                )}
                {m === "have" && (
                  <Shield className="w-3 h-3 inline-block mr-1" />
                )}
                {m === "want" && (
                  <Crosshair className="w-3 h-3 inline-block mr-1" />
                )}
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Count */}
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

      {/* Grid */}
      {displayedItems.length === 0 ? (
        <div className="py-24 text-center border border-dashed border-[#222] bg-[#050505]">
          <Crosshair className="w-10 h-10 text-[#333] mx-auto mb-4" />
          <p className="text-[#444] text-[10px] font-black uppercase tracking-[0.3em]">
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
            {displayedItems.map((item, idx) => {
              const mode = getItemMode(item, idx);
              if (activeMode !== "all" && activeMode !== mode) return null;

              return (
                <MarketplaceTradingCard
                  key={getId(item)}
                  item={item}
                  mode={mode}
                  quantity={1 + (idx % 5)}
                  listingPrice={
                    getValue(item) + Math.floor(Math.random() * 5000)
                  }
                  onTrade={(i) => console.log("[Trade]", getName(i))}
                />
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Footer Terminal Line */}
      <div className="border-t border-[#1a1a1a] pt-4 mt-8">
        <p className="text-[8px] font-data text-[#222] uppercase tracking-[0.3em] text-center">
          SHiESTY MARKETPLACE v2.4 // RAID THEORY DATA INTEGRATION // ALL PRICES
          IN RAIDER DOLLARS ($)
        </p>
      </div>
    </div>
  );
}
