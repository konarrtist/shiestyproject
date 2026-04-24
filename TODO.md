# TODO: Integrate MarketplaceTradingHub

## Step 1: Wire up Navigation

- [x] Add `tradinghub` route in `App.tsx`
- [x] Add "TRADING HUB" nav link in `Header.tsx`

## Step 2: Refactor MarketplaceTradingHub.tsx

- [x] Keep RaidTheory mock data as catalog/browse view
- [x] Add tabs: CATALOG | LIVE FEED | STASH EXPORT
  - Note: TODO originally said BROWSE | MY LISTINGS | SELL FROM STASH
  - "MY LISTINGS" tab not yet implemented (would show user's active listings)
- [x] Fetch real user stash via `fetchStash()` (now via `usePlayer().stashItems`)
- [x] Fetch real active listings via `MarketService.getActiveListings()`
- [x] Add "Create Listing" flow from stash (same logic as ItemsPage/StorePage)
- [x] Integrate `usePlayer()` for live Raider Dollars
- [x] Removed `// @ts-nocheck` and fixed TypeScript types

## Step 3: Enhance PlayerContext

- [x] Add `stashItems` to context for shared inventory state
- [x] Fetch stash in `loadData()` via `fetchStash()`

## Step 4: Fix Build Errors (Deploy Readiness)

- [x] Fix CodexPage.tsx missing closing tags (broken JSX)
- [x] Fix `src/data/items.ts` import path (`./services` → `../services`)
- [x] Fix `src/metaforge.ts` Next.js-only `next: { revalidate }` fetch option
- [x] TypeScript compiles clean (`npx tsc --noEmit`)

## Step 5: Pending / Future

- [ ] Add "MY LISTINGS" tab to Trading Hub (filter active listings by current user)
- [ ] Implement `SECURE_TRADE` buy action in ListingRow
- [ ] Run full test suite: navigation, catalog browse, listings view, create listing
- [ ] Run `npm run build` for production verification
- [ ] Verify all RaidTheory API links return valid data
