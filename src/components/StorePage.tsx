import { useEffect, useState } from "react";
import { MarketService } from "../services/marketService";
import { fetchStash, fetchStoreListings } from "../lib/api";
import {
  ShoppingCart,
  Star,
  Search,
  PlusCircle,
  ArrowRightLeft,
  Warehouse,
  PackageOpen,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function StorePage() {
  const [activeListings, setActiveListings] = useState<any[]>([]);
  const [personalStash, setPersonalStash] = useState<any[]>([]);
  const [storeStash, setStoreStash] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"sell" | "buy" | "supply">("buy");
  const [showCreate, setShowCreate] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Create Listing State
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [askingPrice, setAskingPrice] = useState("");

  useEffect(() => {
    fetch("/api/auth/user")
      .then((res) => res.json())
      .then((u) => setCurrentUser(u))
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch active peer-to-peer listings from Firebase
        const listings = await MarketService.getActiveListings();
        setActiveListings(listings || []);

        // Fetch user's own stash via session-based proxy
        const stashRes = await fetchStash();
        const stashItems = stashRes?.data?.items || stashRes?.items || [];
        if (stashItems.length) {
          setPersonalStash(stashItems);
        }

        // Fetch public store backend stash
        const storeRes = await fetchStoreListings();
        if (storeRes?.inventory) {
          setStoreStash(storeRes.inventory);
        }
      } catch (err: any) {
        console.error("Market fetch failed:", err);
        setError(
          "UPLINK_COMM_ERROR: Unable to sync global market data. Please update your API key in Settings.",
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCreateListing = async () => {
    if (!selectedItem || !askingPrice) return;
    try {
      await MarketService.createListing(selectedItem, parseFloat(askingPrice));

      // Refresh
      const updatedListings = await MarketService.getActiveListings();
      setActiveListings(updatedListings || []);
      setShowCreate(false);
      setSelectedItem(null);
      setAskingPrice("");
    } catch (err: any) {
      alert(err.message || "Failed to create listing");
    }
  };

  const getItemName = (item: any) => {
    if (!item) return "Unknown Item";
    const name =
      item.itemName ||
      item.name ||
      (typeof item === "string" ? item : "Unknown Item");
    if (typeof name === "object" && name !== null) {
      return (
        name.en ||
        name.name ||
        name.itemName ||
        "Unknown Item"
      ).toString();
    }
    return String(name || "Unknown Item");
  };

  const allAvailableItems = (personalStash || []).filter((v, i, a) => {
    if (!v) return false;
    const vName = getItemName(v);
    if (!vName || vName === "Unknown Item") return false;
    return a.findIndex((t) => getItemName(t) === vName) === i;
  });

  if (loading)
    return (
      <div className="py-24 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-[#39FF14] text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">
          Syncing Global Market Data...
        </p>
      </div>
    );

  if (error)
    return (
      <div className="py-24 flex flex-col items-center justify-center text-center px-4">
        <div className="w-16 h-16 mb-4 border border-[#FF073A]/30 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-[#FF073A]" />
        </div>
        <p className="text-[#FF073A] text-[10px] font-black uppercase tracking-[0.3em] mb-2 font-mono">
          UPLINK_FAULT
        </p>
        <p className="text-white/60 text-[10px] max-w-xs">{error}</p>
      </div>
    );

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 mt-8">
      {/* Marketplace Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222] pb-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-widest text-white">
            The Market
          </h1>
          <p className="text-[10px] text-[#39FF14] font-data uppercase tracking-[0.4em] mt-1">
            SHiESTY RAiDERS TRADE NETWORK
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-2 bg-[#39FF14] hover:bg-white text-black px-6 py-2.5 font-black uppercase text-[10px] tracking-widest transition-colors shadow-[0_0_15px_rgba(57,255,20,0.15)]"
          >
            <PlusCircle className="w-4 h-4" /> Create Listing
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="raider-box p-6 bg-[#080808] border border-[#39FF14]/30 mb-8">
              <div className="scanline opacity-10" />
              <h2 className="text-sm font-black text-[#39FF14] uppercase tracking-widest mb-4 border-b border-[#222] pb-2">
                Deploy New Trade Contract
              </h2>

              {!currentUser ? (
                <div className="py-4 text-center">
                  <p className="text-red-500 text-[10px] font-black uppercase">
                    AUTHENTICATION_REQUIRED_TO_LIST_ITEMS
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-[9px] text-[#71717A] font-data uppercase mb-2">
                      Item to Sell (From Your Account)
                    </label>
                    <select
                      className="w-full bg-black border border-[#222] text-white p-3 text-xs focus:border-[#39FF14] outline-none appearance-none"
                      onChange={(e) => {
                        const match = allAvailableItems.find(
                          (i) => getItemName(i) === e.target.value,
                        );
                        setSelectedItem(match);
                      }}
                    >
                      <option value="">Select an item...</option>
                      {allAvailableItems.map((item: any, idx: number) => {
                        const name = getItemName(item);
                        return (
                          <option key={idx} value={name}>
                            {name} (x{item.quantity || 1})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] text-[#FFB800] font-data uppercase mb-2">
                      Asking Price (RD Value)
                    </label>
                    <input
                      type="number"
                      value={askingPrice}
                      onChange={(e) => setAskingPrice(e.target.value)}
                      placeholder="e.g. 50000"
                      className="w-full bg-black border border-[#222] text-[#FFB800] p-3 text-xs focus:border-[#FFB800] outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={handleCreateListing}
                      disabled={!selectedItem || !askingPrice}
                      className="w-full py-3 bg-[#39FF14] text-black font-black uppercase text-xs hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Initialize Contract
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#222]">
        <button
          onClick={() => setActiveTab("buy")}
          className={`px-6 py-4 text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === "buy" ? "bg-[#111] text-[#39FF14] border-t-2 border-[#39FF14]" : "bg-transparent text-[#71717A] hover:bg-[#080808] hover:text-white"}`}
        >
          <ShoppingCart className="w-4 h-4 inline-block mr-2" />
          P2P Postings ({activeListings.length})
        </button>
        <button
          onClick={() => setActiveTab("supply")}
          className={`px-6 py-4 text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === "supply" ? "bg-[#111] text-[#FFB800] border-t-2 border-[#FFB800]" : "bg-transparent text-[#71717A] hover:bg-[#080808] hover:text-white"}`}
        >
          <Warehouse className="w-4 h-4 inline-block mr-2" />
          Supply Drop ({storeStash.length})
        </button>
        <button
          onClick={() => setActiveTab("sell")}
          className={`px-6 py-4 text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === "sell" ? "bg-[#111] text-[#00D1FF] border-t-2 border-[#00D1FF]" : "bg-transparent text-[#71717A] hover:bg-[#080808] hover:text-white"}`}
        >
          <ArrowRightLeft className="w-4 h-4 inline-block mr-2" />
          History
        </button>
      </div>

      {activeTab === "buy" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-black text-[#71717A] uppercase tracking-[0.3em]">
              LIVE_OPERATIVE_OFFERS
            </h3>
            <div className="flex items-center gap-2">
              <Search className="w-3 h-3 text-[#39FF14]" />
              <input
                type="text"
                placeholder="FILTER_ITEM_... "
                className="bg-transparent border-b border-[#222] text-[10px] text-[#39FF14] outline-none focus:border-[#39FF14] pb-1 w-48 font-data px-2"
              />
            </div>
          </div>

          <div className="space-y-3">
            {activeListings.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-[#222] bg-[#050505]">
                <p className="text-[#444] text-[10px] font-black uppercase tracking-[0.3em]">
                  No Active Orders in Sector
                </p>
              </div>
            ) : (
              activeListings.map((order: any, idx: number) => {
                const itemName = getItemName(order);
                const safeName =
                  typeof itemName === "string"
                    ? itemName.replace(/ /g, "_")
                    : "Unknown_Item";
                const itemIcon =
                  order.item?.icon ||
                  order.item?.iconURL ||
                  `https://arc-raiders-wiki.vercel.app/api/icons/${safeName.toLowerCase()}.png`;

                return (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={order.id || idx}
                    className="raider-box flex flex-col md:flex-row md:items-center justify-between p-5 bg-[#0A0A0C] border border-[#222] group"
                  >
                    {/* Seller Info */}
                    <div className="w-full md:w-1/4 flex items-center gap-3 mb-4 md:mb-0 border-r border-[#222] pr-4">
                      <div className="w-10 h-10 bg-[#111] border border-[#333] flex items-center justify-center text-xs font-black text-[#39FF14]">
                        {order.sellerName ? order.sellerName.charAt(0) : "?"}
                      </div>
                      <div>
                        <p className="text-xs font-black text-white">
                          {order.sellerName || "IDENT_UNKNOWN"}
                        </p>
                        <div className="flex items-center gap-1 mt-1 text-[8px] text-[#39FF14] font-data">
                          TRUST_LEVEL: MAX
                        </div>
                      </div>
                    </div>

                    {/* Trade Details */}
                    <div className="w-full md:w-2/4 flex items-center justify-center gap-12 mb-4 md:mb-0 px-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-black border border-[#222] p-2 flex items-center justify-center relative shadow-inner">
                          <img
                            src={itemIcon}
                            className="max-w-full max-h-full object-contain"
                            alt="item"
                            onError={(e) =>
                              (e.currentTarget.src =
                                "/assets/item-placeholder.png")
                            }
                          />
                          <div className="absolute top-0 right-0 bg-[#39FF14] text-black text-[8px] font-black px-1 leading-tight">
                            x{order.quantity || 1}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-white uppercase tracking-wider">
                            {itemName}
                          </p>
                          <p className="text-[8px] text-[#71717A] font-data">
                            OFFER_TYPE: SALE
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full border border-[#222] flex items-center justify-center mb-1">
                          <ArrowRightLeft className="w-3 h-3 text-[#444]" />
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <span className="text-[8px] text-[#FFB800] uppercase font-data mb-1">
                          WANTED_VALUE
                        </span>
                        <span className="text-lg font-black text-[#FFB800] font-data flex items-center gap-2">
                          {order.price ? order.price.toLocaleString() : "OFFER"}
                          <span className="text-[9px] text-[#71717A]">RD</span>
                        </span>
                      </div>
                    </div>

                    {/* Action */}
                    <div className="w-full md:w-1/4 flex items-center justify-end border-l border-[#222] pl-4">
                      <button className="bg-transparent hover:bg-[#39FF14] text-[#39FF14] hover:text-black border border-[#39FF14] px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-all shadow-[0_0_10px_rgba(57,255,20,0.1)]">
                        SECURE_TRADE
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      )}

      {activeTab === "supply" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-black text-[#FFB800] uppercase tracking-[0.3em]">
              HUB_STASH_AVAILABILITY
            </h3>
            <p className="text-[9px] text-[#71717A] uppercase font-data">
              DIRECT_FROM_RAIDER_VAULT
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {storeStash.length === 0 ? (
              <div className="col-span-full py-20 text-center border border-dashed border-[#222]">
                <p className="text-[#444] text-[10px] font-black uppercase">
                  VAULT_EMPTY_OR_UNAVAILABLE
                </p>
              </div>
            ) : (
              storeStash.map((item: any, idx: number) => {
                const itemName = getItemName(item);
                const safeName = itemName.replace
                  ? itemName.replace(/ /g, "_")
                  : "Unknown_Item";
                return (
                  <motion.div
                    key={`supply-${idx}-${itemName}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.01 }}
                    className="raider-box p-3 bg-[#080808] border border-[#222] flex flex-col items-center group cursor-pointer hover:border-[#FFB800]/50"
                  >
                    <div className="w-16 h-16 mb-2 flex items-center justify-center p-2 bg-black border border-[#111]">
                      <img
                        src={
                          item.icon ||
                          `https://arc-raiders-wiki.vercel.app/api/icons/${safeName}.png`
                        }
                        className="max-w-full max-h-full object-contain"
                        alt="item"
                      />
                    </div>
                    <p className="text-[9px] text-white font-black uppercase text-center truncate w-full mb-1">
                      {itemName}
                    </p>
                    <div className="flex justify-between w-full mt-2 border-t border-[#111] pt-2">
                      <span className="text-[8px] text-[#71717A] uppercase font-data">
                        QTY
                      </span>
                      <span className="text-[10px] text-[#FFB800] font-black">
                        X{item.quantity || 1}
                      </span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      )}

      {activeTab === "sell" && (
        <div className="py-24 text-center">
          <PackageOpen className="w-12 h-12 text-[#00D1FF] mx-auto mb-4 opacity-20" />
          <p className="text-[#00D1FF] text-[10px] font-black uppercase tracking-[0.4em]">
            Transaction History Offline
          </p>
          <p className="text-[9px] text-[#444] mt-2 font-data">
            COMM_RELAY_SYNC_REQUIRED
          </p>
        </div>
      )}
    </div>
  );
}
