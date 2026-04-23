**PROJECT: SHiESTY COMPANION & TRADING HUB (STRICT DATA MODE)**

1. CORE OBJECTIVE: Build a live-syncing dashboard that pulls from 'dandwyer/arcraiders-data' and 'RaidTheory' repositories. PROHIBITED: Hardcoded or placeholder stats.

2. WEAPON & ITEM CODEX:
   - Data Source: 'https://github.com/dandwyer/arcraiders-data/tree/main/items'
   - Logic: Map weapons and items using the 'ItemDetailPage' schema provided.
   - Display Fields: weaponDetails, ammoType, magazineSize, durability, maxMods, upgradePath.
   - Attachments: If an item ID contains mod slots, fetch the sub-items from 'Augment' types.

3. HIDEOUT & QUEST SYSTEM:
   - Hideout Logic: Implement 'hideoutUpgrade' and 'level' trackers using 'https://github.com/dandwyer/arcraiders-data/tree/main/hideout'.
   - Quest Sync: Show 'questRequirement' and 'questReward'. Match 'rewardedBy' to specific Vendor or NPC IDs.

4. MARKETPLACE & DISCORD INTEGRATION:
   - Store Link: The Marketplace must function as a 'Discord Bot Store'.
   - Sync: Use 'Navigation: stash' logic to display the user's real-time ARC Raiders inventory.
   - Trading: Use 'vendorCost' (Raider Coins) and 'vendorLimit' fields to set floor prices for trades.

5. LIVE EVENT TICKER:
   - Map Events: Implement a real-time countdown for: nightRaid, electromagneticStorm, coldSnap, matriarch, and harvester.
   - Notification Logic: Use the 'startsIn' and 'endsIn' logic from the MapEvents schema.

6. IMAGE ASSET PIPELINE:
   - All item visuals MUST pull from: 'https://github.com/dandwyer/arcraiders-data/tree/main/images/items'.
   - Dynamic Mapping: Construct image URLs as: `https://raw.githubusercontent.com/dandwyer/arcraiders-data/main/images/items/${itemID}.png`.---
     name: shiesty
     description: Brief description of what this Skill does and when to use it

---

# Shiesty

## Instructions

Provide clear, step-by-step guidance for Blackbox agents.

## Examples

Show concrete examples of using this Skill.
