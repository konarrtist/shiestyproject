import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  ArrowUpDown,
  Coins,
  Package,
  AlertTriangle,
  Radio,
  Crosshair,
  ShoppingCart,
  ListChecks,
  Loader2,
  CheckCircle2,
} from "lucide-react";

/* === CUSTOM IMPORTS - Ensure these exist in your folders === */
import { MarketService } from "../services/marketService";
import { usePlayer } from "../context/PlayerContext";
import { RARITY_COLORS } from "../constants";

const RAIDTHEORY_DATA_URL =
  "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/data/items.json";

/* ==================== HELPERS & STYLING ==================== */
const getId = (item: any) => item.id || item.ItemID || item.itemID || "unknown";
const getName = (item: any) => item.name || item.Name || "Unknown Item";
const getValue = (item: any) =>
  item.vendorCost || item.VendorCost || item.value || item.Value || 0;
const getRarity = (item: any) =>
  (item.rarity || item.Rarity || "Common").toLowerCase();
const getType = (item: any) =>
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

const getItemIconUrl = (id: string) =>
  `https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/${id}.png`;

const getStashIconUrl = (item: any) => {
  if (item.icon && item.icon.startsWith("http")) return item.icon;
  const name = typeof item.name === "object" ? item.name?.en : item.name;
  const cleanName = name?.replace(/ /g, "_");
  return `https://arcraiders.wiki/wiki/Special:FilePath/${cleanName}.png`;
};

/* ==================== SUB-COMPONENTS ==================== */

export function MarketplaceTradingCard({
  item,
  mode = "have",
  listingPrice,
  quantity = 1,
  onTrade,
}: any) {
  const itemId = getId(item);
  const itemName = getName(item);
  const baseValue = getValue(item);
  const rarity = getRarity(item);
  const itemType = getType(item);
  const tradeValue = listingPrice ?? baseValue;
  const isWant = mode === "want";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.015 }}
      className={`raider-box relative flex flex-col bg-[#0A0A0C] ${getRarityBorderClass(rarity)} border hover:border-[#39FF14]/70 transition-all group cursor-pointer overflow-hidden`}
      onClick={() => onTrade?.(item)}
    >
      <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
        <span
          className={`px-2 py-0.5 text-[8px] font-black uppercase font-data border ${isWant ? "border-[#FF073A]/40 text-[#FF073A] bg-[#FF073A]/10" : "border-[#39FF14]/40 text-[#39FF14] bg-[#39FF14]/10"}`}
        >
          {isWant ? "WANTED" : "AVAILABLE"}
        </span>
      </div>
      <div className="relative w-full aspect-square bg-black border-b border-[#1a1a1a] flex items-center justify-center p-4">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(#39FF14 0.5px, transparent 0.5px)",
            backgroundSize: "10px 10px",
          }}
        />
        <img
          src={getItemIconUrl(itemId)}
          alt={itemName}
          className="w-full h-full object-contain relative z-10 transition-transform group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src =
              "https://cdn.metaforge.app/arc-raiders/icons/item-placeholder.webp";
          }}
        />
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px]"
          style={{ backgroundColor: getRarityColor(rarity) }}
        />
      </div>
      <div className="p-3 flex flex-col gap-2 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-data text-[#71717A] uppercase tracking-widest">
            {itemType}
          </span>
          <Crosshair className="w-3 h-3 text-[#333]" />
        </div>
        <h3 className="text-[11px] font-black text-white uppercase truncate font-data group-hover:text-[#39FF14] transition-colors">
          {itemName}
        </h3>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[7px] font-data text-[#71717A] uppercase mb-0.5">
              EST. VALUE
            </span>
            <span className="text-sm font-black text-[#FFB800] font-data flex items-center gap-1">
              <Coins className="w-3 h-3" />
              {tradeValue.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ListingRow({ order, index }: any) {
  const itemName = getName(order.item || order);
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="raider-box flex flex-col md:flex-row md:items-center justify-between p-5 bg-[#0A0A0C] border border-[#222] group hover:border-[#39FF14]/30"
    >
      <div className="w-full md:w-1/4 flex items-center gap-3 border-r border-[#222] pr-4">
        <div className="w-10 h-10 bg-[#111] border border-[#333] flex items-center justify-center text-[#39FF14] font-black">
          {order.sellerName?.charAt(0) || "S"}
        </div>
        <div>
          <p className="text-xs font-black text-white uppercase">
            {order.sellerName || "SHiESTY_OP"}
          </p>
          <p className="text-[8px] text-[#39FF14] font-data uppercase tracking-tighter">
            Verified Merchant
          </p>
        </div>
      </div>
      <div className="w-full md:w-2/4 flex items-center justify-between px-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-black border border-[#222] p-2">
            <img
              src={order.item?.icon || getStashIconUrl(order)}
              className="w-full h-full object-contain"
              alt=""
            />
          </div>
          <div>
            <p className="text-[10px] font-black text-white uppercase">
              {itemName}
            </p>
            <p className="text-[8px] text-[#71717A] font-data">
              QUANTITY: {order.quantity || 1}
            </p>
          </div>
        </div>
        <div className="text-center">
          <span className="text-[8px] text-[#FFB800] uppercase block mb-1">
            Asking Price
          </span>
          <span className="text-lg font-black text-[#FFB800] font-data">
            ${order.price?.toLocaleString() || 0}
          </span>
        </div>
      </div>
      <button className="bg-transparent hover:bg-[#39FF14] text-[#39FF14] hover:text-black border border-[#39FF14] px-8 py-3 text-[10px] font-black uppercase transition-all tracking-widest">
        SECURE_TRADE
      </button>
    </motion.div>
  );
}

/* ==================== MAIN HUB ==================== */
export default function MarketplaceTradingHub() {
  const player = usePlayer();
  const raiderDollars = player?.raiderDollars || 0;

  const [activeTab, setActiveTab] = useState<"browse" | "listings" | "sell">(
    "browse",
  );
  const [catalogItems, setCatalogItems] = useState<any[]>([]);
  const [activeListings, setActiveListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const stashItems = player?.stashItems || [];

  const [searchQuery, setSearchQuery] = useState("");
  const [filterRarity, setFilterRarity] = useState("all");
  const [selectedStashItem, setSelectedStashItem] = useState<any>(null);
  const [listingPrice, setListingPrice] = useState("");

  useEffect(() => {
    async function init() {
      try {
        const [catRes, listingsRes] = await Promise.all([
          fetch(RAIDTHEORY_DATA_URL).then((r) => r.json()),
          MarketService.getActiveListings().catch(() => []),
        ]);
        setCatalogItems(catRes || []);
        setActiveListings(listingsRes || []);
      } catch (err) {
        console.error("Link Failure", err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleCreateListing = async () => {
    if (!selectedStashItem || !listingPrice) return;
    try {
      await MarketService.createListing(
        selectedStashItem,
        parseInt(listingPrice),
      );
      alert("CONTRACT BROADCAST SUCCESS");
      setSelectedStashItem(null);
      setListingPrice("");
      const updated = await MarketService.getActiveListings();
      setActiveListings(updated);
    } catch (e) {
      alert("UPLINK FAILED");
    }
  };

  const filteredCatalog = useMemo(() => {
    let result = catalogItems.filter((i) =>
      getName(i).toLowerCase().includes(searchQuery.toLowerCase()),
    );
    if (filterRarity !== "all")
      result = result.filter((i) => getRarity(i) === filterRarity);
    return result.slice(0, 48);
  }, [catalogItems, searchQuery, filterRarity]);

  if (loading)
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center bg-black">
        <Loader2 className="w-12 h-12 text-[#39FF14] animate-spin mb-4" />
        <p className="text-[#39FF14] text-[10px] font-black uppercase tracking-[0.5em] font-data animate-pulse">
          Establishing Connection...
        </p>
      </div>
    );

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 mt-8 pb-12 font-data bg-black text-white">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222] pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-4xl font-black uppercase tracking-tighter">
              Marketplace
            </h1>
            <div className="h-2 w-2 bg-[#39FF14] animate-ping" />
          </div>
          <p className="text-[10px] text-[#71717A] uppercase tracking-[0.4em] mt-1">
            SHiESTY Market Protocol v2.4 // Online
          </p>
        </div>
        <div className="px-5 py-3 bg-[#080808] border border-[#222] flex items-center gap-3">
          <Coins className="w-4 h-4 text-[#FFB800]" />
          <span className="text-sm font-black text-[#FFB800] tracking-widest">
            ${raiderDollars.toLocaleString()} RD
          </span>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-1 border-b border-[#222]">
        {[
          { key: "browse", label: "CATALOG", icon: Package },
          { key: "listings", label: "LIVE FEED", icon: ListChecks },
          { key: "sell", label: "STASH EXPORT", icon: ShoppingCart },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as any)}
            className={`px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 border-b-2 ${activeTab === t.key ? "border-[#39FF14] text-[#39FF14] bg-[#39FF14]/5" : "border-transparent text-[#444] hover:text-white"}`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* BROWSE */}
      {activeTab === "browse" && (
        <div className="space-y-6">
          <div className="raider-box p-4 bg-[#080808] border border-[#222] flex flex-col lg:flex-row gap-6">
            <div className="flex items-center gap-3 flex-1">
              <Search className="w-4 h-4 text-[#39FF14]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="FILTER_ITEM_IDENTITY..."
                className="bg-transparent border-b border-[#222] text-[11px] text-white outline-none focus:border-[#39FF14] pb-1 w-full"
              />
            </div>
            <select
              value={filterRarity}
              onChange={(e) => setFilterRarity(e.target.value)}
              className="bg-black border border-[#222] text-[10px] text-white px-4 py-2 uppercase outline-none focus:border-[#39FF14]"
            >
              {[
                "all",
                "common",
                "uncommon",
                "rare",
                "epic",
                "legendary",
                "exotic",
              ].map((r) => (
                <option key={r} value={r}>
                  {r.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filteredCatalog.map((item, idx) => (
              <MarketplaceTradingCard key={idx} item={item} />
            ))}
          </div>
        </div>
      )}

      {/* LIVE LISTINGS */}
      {activeTab === "listings" && (
        <div className="space-y-4">
          {activeListings.length > 0 ? (
            activeListings.map((order, idx) => (
              <ListingRow key={idx} order={order} index={idx} />
            ))
          ) : (
            <div className="py-24 text-center border border-dashed border-[#222]">
              <Radio className="w-8 h-8 text-[#1a1a1a] mx-auto mb-4" />
              <p className="text-[#444] text-[10px] font-black uppercase tracking-widest">
                No active transmissions in sector
              </p>
            </div>
          )}
        </div>
      )}

      {/* SELL FROM STASH */}
      {activeTab === "sell" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] text-[#39FF14] font-black uppercase tracking-widest flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-[#39FF14] rounded-full animate-pulse" />{" "}
                Local Assets
              </span>
              <span className="text-[10px] text-[#444] font-data">
                {stashItems.length} Items Indexed
              </span>
            </div>
            <div className="grid grid-cols-3 md:grid-cols-5 gap-3 overflow-y-auto max-h-[600px] p-3 bg-[#050505] border border-[#1a1a1a] raider-box">
              {stashItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedStashItem(item)}
                  className={`raider-box p-4 bg-[#0A0A0C] border cursor-pointer transition-all ${selectedStashItem?.id === item.id ? "border-[#39FF14] bg-[#39FF14]/5" : "border-[#222] hover:border-[#444]"}`}
                >
                  <div className="relative aspect-square mb-3">
                    <img
                      src={getStashIconUrl(item)}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                    <span className="absolute -top-1 -right-1 bg-[#39FF14] text-black text-[8px] font-black px-1">
                      x{item.quantity}
                    </span>
                  </div>
                  <p className="text-[9px] text-white font-black truncate uppercase">
                    {item.name}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#080808] border border-[#222] p-8 h-fit sticky top-4 raider-box">
            <h2 className="text-[#39FF14] font-black text-xs uppercase mb-8 flex items-center gap-3">
              <Radio className="w-4 h-4 animate-pulse" /> Trade Terminal
            </h2>
            {selectedStashItem ? (
              <div className="space-y-6">
                <div className="p-4 bg-black border border-[#222]">
                  <p className="text-[8px] text-[#71717A] uppercase mb-1">
                    Target Asset
                  </p>
                  <p className="text-white text-[11px] font-black uppercase">
                    {selectedStashItem.name}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-[8px] text-[#71717A] uppercase font-data">
                    Credit Value (RD)
                  </label>
                  <input
                    type="number"
                    value={listingPrice}
                    onChange={(e) => setListingPrice(e.target.value)}
                    placeholder="000,000"
                    className="w-full bg-black border border-[#222] p-4 text-sm text-[#FFB800] font-data outline-none focus:border-[#39FF14]"
                  />
                </div>
                <button
                  onClick={handleCreateListing}
                  className="w-full bg-[#39FF14] text-black font-black py-5 text-[10px] uppercase tracking-[0.3em] shadow-[0_0_20px_rgba(57,255,20,0.2)]"
                >
                  INITIALIZE CONTRACT
                </button>
                <button
                  onClick={() => setSelectedStashItem(null)}
                  className="w-full text-[#444] hover:text-white text-[8px] font-black uppercase"
                >
                  Cancel Selection
                </button>
              </div>
            ) : (
              <div className="py-24 text-center border border-dashed border-[#222]">
                <Package className="w-8 h-8 text-[#111] mx-auto mb-4" />
                <p className="text-[#333] text-[9px] font-black uppercase tracking-widest font-data">
                  Awaiting Selection Signal...
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
