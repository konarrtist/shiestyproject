import axios from "axios";
import { env } from "../lib/env";

export class MarketService {
  static async createListing(item: any, price: number) {
    try {
      const response = await axios.post("/api/market/list", { item, price });
      return response.data;
    } catch (e) {
      console.error("Market listing failed:", e);
      throw e;
    }
  }

  static async getActiveListings() {
    try {
      if (typeof window !== "undefined") {
        const res = await axios.get("/api/market/active");
        return res.data || [];
      }
      return [];
    } catch (e) {
      console.error("Market data fetch failed:", e);
      return [];
    }
  }

  static async deleteListing(listingId: string) {
    try {
      const response = await axios.delete(`/api/market/list/${listingId}`);
      return response.data;
    } catch (e) {
      console.error("Failed to remove listing:", e);
      throw e;
    }
  }
}
