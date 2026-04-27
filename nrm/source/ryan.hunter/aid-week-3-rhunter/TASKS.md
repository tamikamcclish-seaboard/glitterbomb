# TASKS.md — FarmSupply Marketplace v2

**Project:** FarmSupply Marketplace v2
**Phase:** 5 — Tasks
**Author:** ?? Project Manager
**Date:** 2026-04-15

---

## Progress

| Metric | Count |
|--------|-------|
| **Total** | 39 |
| **Complete** | 36 |
| **In Progress** | 1 |
| **Blocked** | 0 |
| **Remaining** | 9 |

---

## Milestone 1 — Foundation (PLAN.md Phases 1–3)

CSS custom properties, dark mode, toast notifications, and data model updates. These are infrastructure features that all other features depend on.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ? Developer | **CSS custom properties for theming** — Replace all hardcoded colors in existing CSS with CSS custom properties on `:root`. Define light-theme variables (`--bg-primary`, `--text-primary`, `--card-bg`, `--border`, `--accent`, `--accent-hover`, etc.) per PLAN.md Section A. All existing visual appearance must remain identical after this refactor. | All existing colors replaced with `var(--property)` references; app looks identical to current version in light mode | ? |
| 2 | ? Developer | **Dark mode toggle + persistence** — Add `.dark-mode` class overrides for all CSS custom properties. Add moon/sun toggle icon in header. Implement `toggleDarkMode()` and `initDarkMode()`. Persist preference in `sag_preferences` localStorage key. Toast on toggle. | Toggle switches all colors; preference survives page refresh; toast shows "Dark mode enabled/disabled" | ? |
| 3 | ? Developer | **Toast notification system** — Build `showToast(message, type)` function. Fixed container top-right (bottom-center on mobile). Types: success (green), info (blue), warning (orange), error (red). Slide-in animation, auto-dismiss after 3s with fade-out. Stack multiple toasts vertically. Per PLAN.md Section B. | `showToast('Test', 'success')` shows a green toast that auto-dismisses after 3s; multiple toasts stack | ? |
| 4 | ? Developer | **Data model updates** — Add `stock` field (integer) to all 15 supplies in `DEFAULT_SUPPLIES`. Bump version from `pig-farm-v4-amazon` to `pig-farm-v5-marketplace`. Update `resetForPigFarmUpdate()` to clear old data and load new defaults. Add new localStorage keys: `sag_favorites`, `sag_schedules`, `sag_reservations`, `sag_announcements`, `sag_preferences`. Per PLAN.md Sections 4 + 5. | App loads with stock values on all supplies; version check triggers clean migration from v4 to v5; new localStorage keys initialized | ? |
| 5 | ?? Tester | **Verify Milestone 1** — Dark mode: toggle on/off, refresh (persists), all text readable, contrast OK on cards and modals. Toast: add to cart triggers toast, auto-dismisses after 3s, multiple toasts stack. Data model: supplies have stock values, localStorage shows v5 version, new keys present. | All Milestone 1 checklist items pass per PLAN.md Section 7 | ? |

---

## Milestone 2 — Inventory & Stock (PLAN.md Phases 4–5)

Stock level badges on catalog cards, out-of-stock reserve system, and reservations page. Depends on M1 (data model with stock fields, toast system).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 6 | ? Developer | **Stock status badges on catalog cards** — Implement `getStockStatus(stock)` returning "In Stock" / "Low Stock" (=10) / "Out of Stock" (0). Add colored badges to catalog cards (green/orange/red). Add stock column to Admin Supplies tab with inline editable quantity field. Per PLAN.md Section D. | Catalog cards show correct stock badges; admin can edit stock values inline; changes persist | ? |
| 7 | ? Developer | **Reserve system + Reservations page** — Out-of-stock items show "Reserve" button instead of "Add to Cart". `openReserveDialog(supplyId)` opens confirmation with quantity selector. `confirmReserve()` saves to `sag_reservations` per farm. Build Reservations page (sub-nav link with count badge) showing item name, quantity, date, status (Pending Restock / Back in Stock). "Add to Cart" button on Back in Stock items. Cancel option. Per PLAN.md Section E, SPEC F16/F28/F29. | Reserve button appears on out-of-stock items; reservations saved per farm; Reservations page lists items with correct statuses; badge shows count | ? |
| 8 | ? Developer | **Admin restock trigger** — When admin increases stock from 0 to >0 in Admin Supplies tab, automatically scan `sag_reservations` across all farms and update matching items from "Pending Restock" to "Back in Stock". Show toast: "{count} reservations updated". Per SPEC F30. | Admin changes stock from 0 to 50; all pending reservations for that supply update to "Back in Stock"; toast confirms count | ? |
| 9 | ?? Tester | **Verify Milestone 2** — Stock badges: verify In Stock (>10), Low Stock (=10), Out of Stock (0) display correctly. Reserve: out-of-stock shows Reserve button, reserve dialog works, Reservations page shows items. Admin restock: update stock from 0?50 triggers reservation status change. Run full M1 regression. | All Milestone 2 checklist items pass; no M1 regressions | ? |

---

## Milestone 3 — Product Experience (PLAN.md Phases 6–9)

Product detail modal, frequently ordered together, quantity presets, and bulk tiered discounts. Depends on M2 (stock badges in modal).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 10 | ? Developer | **Product detail modal** — Clicking a catalog card opens a modal overlay showing: product name, full description, category, unit, price, stock badge, quantity input, and "Add to Cart" button. Close via X button, Escape key, or backdrop click. Focus trap inside modal (Tab cycles through interactive elements). Per PLAN.md Section F, SPEC F1. | Clicking any catalog card opens modal with all fields; all three close methods work; Tab key stays trapped inside modal | ? |
| 11 | ? Developer | **Frequently Ordered Together** — Add `getFrequentlyOrdered(supplyId)` that returns 2-3 items from the same or complementary categories (Feed?Feed Additive, Equipment?Equipment). Display in product detail modal with name, price, and "Add" button. Per PLAN.md Section G, SPEC F2. | Modal shows 2-3 related items; clicking "Add" adds item to cart with toast | ? |
| 12 | ? Developer | **Quantity presets per category** — Define `CATEGORY_PRESETS`: Feed = [1, 48, 960] labeled "1 bag / 1 pallet / 1 truck", Equipment = [1, 5, 10], Health = [1, 12, 48], Maintenance = [1, 6, 24]. Render preset buttons on catalog cards and in detail modal. Clicking a preset fills the quantity input. Per PLAN.md Section H, SPEC F3/UJ14. | Feed cards show "1 bag / 1 pallet / 1 truck" buttons; clicking "1 pallet" sets qty to 48; presets also appear in modal | ? |
| 13 | ? Developer | **Bulk tiered discount system** — Define `DISCOUNT_TIERS` array: 1-9=0%, 10-24=2%, 25-47=3%, 48-95=4% "1 Pallet", 96-479=6% "2+ Pallets", 480-959=8% "10+ Pallets", 960+=10% "Full Truck". Implement `getDiscountTier(qty)` and `calcDiscountedPrice(price, qty)`. Display in cart, bulk order page, and schedule: original price with strikethrough + green discounted price + tier label. Per PLAN.md Section I, SPEC F26/F27/UJ16. | Adding 10 items shows "Bulk Save 2%"; 48 shows "1 Pallet — Save 4%"; 960 shows "Full Truck — Save 10%"; prices calculate correctly; under 10 shows no discount | ? |
| 14 | ?? Tester | **Verify Milestone 3** — Modal: opens on card click, shows all fields, closes 3 ways. Frequently ordered: 2-3 related items shown, Add works. Presets: correct per category, fill qty input. Discounts: test all 7 tier thresholds (1, 10, 25, 48, 96, 480, 960). Run full M1+M2 regression. | All Milestone 3 checklist items pass; no M1/M2 regressions | ? |

---

## Milestone 4 — Personalization (PLAN.md Phases 10–12)

Favorites, multi-farm cart, and farm dashboard. Depends on M3 (toasts for favorites, presets for dashboard).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 15 | ? Developer | **Favorites system** — Add heart icon toggle on catalog cards and in product detail modal. `toggleFavorite(farmId, supplyId)` saves/removes in `sag_favorites` (per farm). Add "Favorites" sub-nav link. Build Favorites page showing saved items with add-to-cart button. Toast on toggle ("Added to favorites" / "Removed from favorites"). Per PLAN.md Section J, SPEC F7/F8/UJ4. | Heart icon toggles filled/outline; favorites persist per farm; Favorites page shows saved items; switching farms shows different favorites | ? |
| 16 | ? Developer | **Multi-farm cart — data refactor** — Refactor cart from flat array to object keyed by farmId: `{ "farm-1": [{supplyId, qty}], "farm-2": [...] }`. Implement `getCartForFarm(farmId)` and `getAllCartItems()`. Update `addToCart()`, `removeFromCart()`, `updateCartQty()` to operate on current farm's cart. Migrate existing `sag_cart` data on version bump. Per PLAN.md Section K, SPEC F10/UJ6. | Adding items for Farm A then switching to Farm B preserves Farm A items; `localStorage` shows multi-farm structure; existing cart data migrated cleanly | ? |
| 17 | ? Developer | **Multi-farm cart — UI update** — Update cart page to group items by farm name with separate subtotals per farm. Add per-farm headers. "Checkout All" button creates one order per farm. Cart badge in header shows total item count across all farms. Bulk discount applies per line item within each farm group. Per PLAN.md Section K, SPEC F10/UJ6. | Cart shows items grouped by farm; checkout creates separate orders per farm; badge shows total count | ? |
| 18 | ? Developer | **Farm dashboard banner** — When a farm is selected, show a dashboard banner above the catalog grid: (1) Recent orders summary — last 3 orders for this farm with dates and totals, (2) Quick reorder buttons for the top 3 most-ordered supplies, (3) Low-stock alerts for items this farm commonly orders that have stock =10. Empty state for farms with no orders: "No previous orders — browse the catalog to get started." Dynamic — updates on farm change. Per PLAN.md Section L, SPEC F9/UJ5. | Dashboard shows recent orders for selected farm; quick reorder adds to cart; low-stock alerts appear; switching farms updates dashboard | ? |
| 19 | ?? Tester | **Verify Milestone 4** — Favorites: toggle persists per farm, Favorites page lists items, add-to-cart works. Multi-farm cart: add for Farm A, switch to Farm B, add items, cart shows both groups, checkout creates 2 orders. Dashboard: recent orders update on farm switch, quick reorder works, empty state for no-order farms. Run full M1-M3 regression. | All Milestone 4 checklist items pass; no previous milestone regressions | ? |

---

## Milestone 5 — Order Lifecycle (PLAN.md Phases 13–14)

Order status tracking, reorder features, and product scheduling. Depends on M4 (multi-farm cart for reorder, toasts).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 20 | ? Developer | **Order status tracking** — Add `status` field to orders (default: "Submitted"). Define `ORDER_STATUSES = ["Submitted", "Processing", "Shipped", "Delivered"]`. Render status progress bar on each order card in Your Orders page (4 steps, current step highlighted, completed steps filled). Per PLAN.md Section M, SPEC F6/UJ3. | Orders show status progress bar; "Submitted" step highlighted for new orders; progress bar visually marks completed steps | ? |
| 21 | ? Developer | **Reorder features** — Add "Buy Again" button next to each line item in order history (adds that item qty 1 to cart + toast). Add "Order Again" button on each order card (adds all items from that order to cart + toast). Per PLAN.md Section M, SPEC F4/F5/UJ2. | "Buy Again" adds single item to cart with toast; "Order Again" adds all items from order to cart with toast | ? |
| 22 | ? Developer | **Scheduling dialog + persistence** — Add "Schedule" button on catalog cards and in product detail modal. `openScheduleDialog(supplyId)` opens dialog with: frequency selector (Weekly/Bi-Weekly/Monthly), quantity input (with presets), start date picker. `confirmSchedule()` saves to `sag_schedules` per farm. Edit/pause/cancel support. Per PLAN.md Section N, SPEC F21/F22/UJ15. | Schedule button opens dialog; setting frequency + qty + date saves schedule; edit/cancel works; data persists in localStorage per farm | ? |
| 23 | ? Developer | **My Schedule page + schedule badges** — Add "My Schedule" sub-nav link. Build page showing all scheduled items for current farm: product name, quantity, frequency, next delivery date, regular price (with bulk discount if qty qualifies). Add "Scheduled" badge on catalog cards for items with active schedules. Per PLAN.md Section N, SPEC F23/F25/UJ15. | My Schedule page lists scheduled items with all fields; "Scheduled" badge appears on catalog cards; bulk discount shown when qty qualifies | ? |
| 24 | ?? Tester | **Verify Milestone 5** — Order status: progress bar shows on orders, correct step highlighted. Reorder: Buy Again adds single item, Order Again adds all items. Scheduling: dialog saves schedule, My Schedule page displays, badges appear, edit/cancel works. Run full M1-M4 regression. | All Milestone 5 checklist items pass; no previous milestone regressions | ? |

---

## Milestone 6 — Administration (PLAN.md Phases 15–16)

Admin orders management, CSV export, announcements system. Depends on M5 (order statuses for admin management).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 25 | ? Developer | **Admin Orders tab** — Add "Orders" tab to Admin Panel. Render all orders across all farms in a table: Order #, Farm, Date, Items, Total, Status. Status is a dropdown (Submitted/Processing/Shipped/Delivered) — changing it updates the order immediately. Add filter dropdowns for farm and status. Per PLAN.md Section O, SPEC F14/UJ10. | Admin Orders tab shows all orders; status dropdown updates order; farm and status filters work correctly | ? |
| 26 | ? Developer | **CSV export for orders** — Add "Export CSV" button in Admin Orders tab. Generate RFC 4180 compliant CSV with headers: Order #, Farm, Date, Items, Total, Status. Sanitize all values: prefix cells starting with `=`, `+`, `-`, `@` with tab character. Quote-wrap all string values. Trigger download via Blob URL. Per PLAN.md Section 6 (CSV Injection Prevention), SPEC NF8. | Clicking Export CSV downloads a valid .csv file; opening in Excel shows correct data; formula injection characters are sanitized | ? |
| 27 | ? Developer | **Admin Announcements tab** — Add "Announcements" section in Admin Panel. Form to create/edit announcement with: message text input, severity picker (info blue / warning orange / alert red), active toggle. Save to `sag_announcements` in localStorage. Edit and delete support. Per PLAN.md Section O, SPEC F17/UJ12. | Admin can create announcement with message + severity; edit/delete works; data persists in localStorage | ? |
| 28 | ? Developer | **Announcement banner display** — If an active announcement exists, render a colored banner at the top of every page: blue for info, orange for warning, red for alert. X button dismisses (saved in sessionStorage via `sag_dismissed_announcements`). Banner reappears on new session. Per PLAN.md Section P, SPEC F18/UJ12. | Active announcement shows colored banner; X dismisses; reopening browser shows banner again; banner gone after dismiss in same session | ? |
| 29 | ?? Tester | **Verify Milestone 6** — Admin Orders: all orders visible, status update works, filters work. CSV: downloads valid file, open in text editor to verify sanitization. Announcements: create/edit/delete, banner displays with correct color, dismiss persists in session. Run full M1-M5 regression. | All Milestone 6 checklist items pass; no previous milestone regressions | ? |

---

## Milestone 7 — Polish & Tutorial (PLAN.md Phases 17–20)

Responsive mobile layout, interactive tutorial, seed data, and accessibility polish. Depends on all previous milestones (tutorial highlights all features).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 30 | ? Developer | **Responsive mobile layout** — Add CSS media queries for breakpoints: 375px, 480px, 768px, 1024px, 1440px. At =768px: hamburger menu (toggleMobileMenu), single-column catalog grid, full-screen modals, larger touch targets (min 44px), compact header. Farm selector full-width on mobile. Per PLAN.md Section Q, SPEC F11/NF4/UJ7. | At 375px: hamburger menu works, single-column grid, full-screen modals; at 768px: tablet layout; at 1440px: full desktop layout | ? |
| 31 | ? Developer | **Tutorial engine** — Build tutorial overlay system: semi-transparent backdrop with spotlight cutout on target element. Tooltip with step title, description, and Next/Skip buttons. `startTutorial()`, `nextStep()`, `prevStep()`, `endTutorial()` functions. Spotlight uses `getBoundingClientRect()` for positioning. Recalculate on resize. Per PLAN.md Section R, SPEC F19. | `startTutorial()` shows spotlight on first element; Next advances to next step; Skip ends tutorial; backdrop blocks interaction outside spotlight | ? |
| 32 | ? Developer | **Tutorial steps + auto-launch** — Define `TUTORIAL_STEPS` array covering: (1) Farm selector, (2) Catalog browse, (3) Product detail click, (4) Add to cart, (5) Quantity presets, (6) Cart page, (7) Favorites, (8) Dark mode toggle, (9) Orders page. Add "?" help icon in header to replay. Auto-launch on first visit (check `sag_preferences.tutorialCompleted`). Set flag on completion. Per PLAN.md Section R, SPEC F19/F20/UJ13. | First visit auto-launches tutorial; all 9 steps highlight correct elements; ? icon replays; completion flag prevents re-launch | ? |
| 33 | ? Developer | **Seed data** — Add sample data for new features: 2-3 sample schedules, 1 sample announcement (info type, active), 2-3 orders with varied statuses (Submitted, Processing, Shipped, Delivered), 1-2 reservations. Update DEFAULT_SUPPLIES stock values to include mix of normal (50+), low (5-10), and out-of-stock (0) items. Per PLAN.md Phase 19, SPEC Seed Data section. | App loads with varied stock levels, pre-existing orders with different statuses, active announcement banner, sample schedules | ? |
| 34 | ? Developer | **Accessibility polish** — Add ARIA attributes: `role="dialog"` and `aria-modal="true"` on modals, `aria-label` on icon buttons, `aria-live="polite"` on toast container, `role="alert"` on announcement banner, `role="navigation"` on nav. Verify focus management: modal open ? focus first element; modal close ? return focus. Tab order logical. Contrast check for both light and dark mode. Per PLAN.md Phase 20, SPEC NF5. | Modals have correct ARIA roles; icon buttons have accessible names; toasts announced by screen readers; Tab order is logical; no contrast failures | ? |
| 35 | ?? Tester | **Verify Milestone 7** — Responsive: test at 375px, 768px, 1024px, 1440px; hamburger menu toggles, single-column on mobile. Tutorial: auto-launches first visit, 9 steps work, ? icon replays, skip works. Seed data: varied stock, orders with statuses, announcement present. Accessibility: keyboard nav modals, ARIA attributes present. Run full M1-M6 regression. | All Milestone 7 checklist items pass; no previous milestone regressions | ? |

---

## Milestone 8 — Release Preparation

Pre-release verification, user testing gate, security audit, and release.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 36 | ?? Tester | **Pre-release full suite verification** — Execute complete test against all 17 SPEC.md Success Criteria (S1–S17). Verify every user journey (UJ1–UJ16) end-to-end. Check localStorage state after each operation. Test in Chrome + Edge. Document pass/fail for each criterion. | All 17 success criteria pass; all 16 user journeys verified; results documented | ? |
| 37 | ? Developer | **Launch app for user testing** — Open index.html in user's default browser via `Start-Process`. User performs hands-on testing of all features. | App opens in browser; user confirms all features work as expected | ? |
| 38 | ??? Auditor | **Security audit** — OWASP Top 10 review: verify all dynamic content uses `esc()`, no raw innerHTML with user input, no eval(), no external requests. Verify CSV export sanitizes formula injection. Check localStorage for sensitive data exposure. Produce AUDIT.md in deliverables/. | AUDIT.md produced with no Critical/High findings; all XSS vectors covered by esc(); CSV sanitization verified | ? |
| 39 | ?? Release Manager | **Commit and push** — Stage all files (index.html, SPEC.md, PROTOTYPE.md, PLATFORM.md, PLAN.md, TASKS.md, AUDIT.md, prototype/). Commit with message "feat: FarmSupply Marketplace v2 — 16 features". Push to dev. | All artifacts committed and pushed to dev branch | ? |

---

## Blocker Log

| Date | Task # | Blocker | Resolution | Status |
|------|--------|---------|------------|--------|
| — | — | — | — | — |

---

## Agent Summary

| Agent | Tasks | Scope |
|-------|-------|-------|
| ? Developer | 28 tasks (T1–T4, T6–T8, T10–T13, T15–T18, T20–T23, T25–T28, T30–T34, T37) | All feature implementation in index.html |
| ?? Tester | 8 tasks (T5, T9, T14, T19, T24, T29, T35, T36) | Manual verification per milestone + pre-release full suite |
| ??? Auditor | 1 task (T38) | OWASP review + AUDIT.md |
| ?? Release Manager | 1 task (T39) | Git commit and push |

---

*Tasks decomposed from PLAN.md 20-phase implementation order by ?? Project Manager — 39 tasks across 8 milestones.*





















