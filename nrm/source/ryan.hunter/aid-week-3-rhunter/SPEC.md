# SPEC.md — FarmSupply Marketplace v2

## Overview

Enhance the existing FarmSupply self-contained HTML marketplace application to deliver an Amazon-style shopping experience for hog farm supplies. The app serves Seaboard Foods farm managers who order feed, equipment, health products, and maintenance supplies for their farms. Version 2 adds product detail views, recommendations, bulk quantity presets, reorder from history, order status tracking, favorites, a farm dashboard, multi-farm cart support, responsive mobile layout, dark mode, toast notifications, admin order management with CSV export, inventory/stock levels, announcement banners, and an interactive how-to tutorial guide. All features remain in a single self-contained HTML file with no server dependency.

---

## Domain & Capability

- **Level 1 Domain:** Live
- **Level 2 Capability:** Site Management — Procurement

---

## Users & Personas

| Persona | Description | Goals |
|---------|-------------|-------|
| **Farm Manager** | Manages one or more hog farms. Orders supplies regularly. | Browse catalog, place orders quickly, reorder past items, track deliveries, manage favorites |
| **Regional Manager** | Oversees multiple farms across a region. | Order for multiple farms in one session, view spending across farms |
| **Admin** | Internal operations staff managing the supply catalog. | Manage supplies/farms, process orders, update statuses, post announcements, monitor stock |

---

## User Journeys

### UJ1 — Browse & View Product Detail
1. Farm Manager selects a farm from the header dropdown
2. Catalog loads showing supply cards in a grid
3. Manager clicks a supply card to open a **product detail modal**
4. Modal shows full description, category, unit info, price, stock level, and a "Frequently Ordered Together" section with 2-3 related items
5. Manager adjusts quantity and clicks "Add to Cart" from the modal (or adds a recommended item)

### UJ2 — Quick Reorder from History
1. Farm Manager navigates to "Your Orders" page
2. Each past order shows a **"Buy Again"** button next to each line item
3. Clicking "Buy Again" adds that item (qty 1) to the current cart with a toast confirmation
4. An entire past order can be re-added via an **"Order Again"** button on the order card

### UJ3 — Order Status Tracking
1. Farm Manager places an order (status: Submitted)
2. Manager views order history and sees a **status progress bar**: Submitted → Processing → Shipped → Delivered
3. Admin updates order statuses from the Admin panel
4. Status changes are reflected immediately in the order history view

### UJ4 — Favorites / Save for Later
1. Farm Manager clicks a **heart/star icon** on any supply card or detail modal
2. Item is saved to a "Favorites" list (persisted in localStorage per farm)
3. A **"Favorites"** nav link appears in the sub-nav, showing saved items with quick add-to-cart
4. Favorites can be removed with a single click

### UJ5 — Farm Dashboard Landing
1. When a farm is selected, the catalog page shows a **dashboard banner** at the top:
   - Recent orders summary (last 3 orders with totals)
   - Quick reorder buttons for frequently ordered items
   - Low-stock alerts (items the farm commonly orders that are low in inventory)
2. Below the dashboard, the normal catalog grid continues

### UJ6 — Multi-Farm Cart
1. Regional Manager selects Farm A, adds items to cart
2. Manager switches to Farm B via the dropdown — cart for Farm A is **preserved** (not cleared)
3. Manager adds items for Farm B
4. At checkout, the cart shows items **grouped by farm** with separate subtotals
5. Submitting creates **one order per farm**

### UJ7 — Responsive Mobile Experience
1. Farm Manager opens the app on a mobile phone
2. Header collapses into a compact layout with a **hamburger menu**
3. Catalog switches to a **single-column card layout**
4. Cart and modals are **full-screen on mobile** with large touch targets
5. Farm selector uses a full-width dropdown

### UJ8 — Dark Mode
1. User clicks a **moon/sun toggle icon** in the header
2. App switches to a dark color scheme (dark backgrounds, light text, adjusted card styles)
3. Preference is saved in localStorage and restored on next visit

### UJ9 — Toast Notifications
1. When a user adds an item to cart, a **toast notification** slides in from the top-right: "✓ {Item} added to cart"
2. When an order is placed: "✓ Order submitted successfully"
3. When a favorite is toggled: "♥ Added to favorites" / "Removed from favorites"
4. Toasts auto-dismiss after 3 seconds with a smooth fade-out animation

### UJ10 — Admin Order Management
1. Admin navigates to Admin Panel → **Orders** tab
2. Sees all orders across all farms in a table: Order #, Farm, Date, Total, Status
3. Admin can **update status** via a dropdown (Submitted → Processing → Shipped → Delivered)
4. Admin can **export all orders to CSV** with a download button
5. Admin can filter orders by farm or status

### UJ11 — Inventory / Stock Levels
1. Admin navigates to Admin Panel → Supplies tab
2. Each supply now shows a **stock quantity** column
3. Admin can **edit stock levels** inline
4. In the catalog, each card shows stock status: "In Stock", "Low Stock" (≤10), or "Out of Stock" (0)
5. Out-of-stock items show a **"Reserve" button** instead of "Add to Cart". Users can reserve items for when stock is replenished
6. After reserving, the user sees a **reservation count badge** on the "Reservations" nav item
7. User navigates to **Reservations** page to check status of reserved items
8. When an admin restocks the item, the reservation status updates to **"Back in Stock"** with a green highlight and an **"Add to Cart"** button
9. User clicks **"Add to Cart"** to move the reserved item into their cart, which removes the reservation

### UJ12 — Announcement Banner
1. Admin creates an announcement from Admin Panel → **Announcements** section
2. Banner appears at the **top of every page** in a colored bar (info blue, warning orange, alert red)
3. Users can dismiss the banner with an X button (dismissed state saved in sessionStorage)
4. Admin can edit or remove the active announcement

### UJ13 — How-To Tutorial Guide
1. First-time visitors (or users clicking a **"?" help icon** in the header) see an interactive tutorial overlay
2. Tutorial highlights UI elements one at a time with a **spotlight effect** and descriptive tooltip
3. Steps cover: selecting a farm, browsing catalog, adding to cart, checking out, viewing orders, using favorites, dark mode toggle
4. Tutorial can be skipped or replayed anytime via the help icon
5. Completion state saved in localStorage

### UJ14 — Quantity Presets for Bulk Items
1. On supply cards and the product detail modal, feed items show **preset quantity buttons**: "1 bag", "1 pallet (48)", "1 truck (960)"
2. Equipment shows: "1", "5", "10"
3. Clicking a preset fills the quantity input; user can still type a custom number
4. Presets are defined per category

### UJ15 — Product Scheduling
1. Farm Manager clicks a **"Schedule"** button on a supply card or product detail modal
2. A scheduling dialog opens where the manager selects: frequency (Weekly, Bi-Weekly, Monthly), start date, and quantity
3. Scheduled items appear on a **"My Schedule"** page accessible from the sub-nav
4. Each scheduled item shows the product name, quantity, frequency, next delivery date, and the regular price
5. Manager can edit frequency/quantity or cancel any scheduled item
6. A **"Schedule"** badge appears on catalog cards for items that are currently scheduled

### UJ16 — Bulk Quantity Discount (Tiered)
1. Farm Manager adds 10 or more of any item to their cart (via catalog, bulk order page, or schedule)
2. The line item automatically shows an **incremental tiered discount** based on quantity — the original price is displayed with strikethrough and the discounted price in green:
   | Quantity | Discount | Label |
   |----------|----------|-------|
   | 1–9 | 0% | Regular price |
   | 10–24 | 2% | Bulk Save 2% |
   | 25–47 | 3% | Bulk Save 3% |
   | 48–95 | 4% | 1 Pallet — Save 4% |
   | 96–479 | 6% | 2+ Pallets — Save 6% |
   | 480–959 | 8% | 10+ Pallets — Save 8% |
   | 960+ | 10% | Full Truck — Save 10% |
3. A **tier-specific label** appears next to the discounted price matching the applicable tier (e.g., "Bulk Save 2%", "1 Pallet — Save 4%", "Full Truck — Save 10%")
4. If the quantity drops below 10, the discount is removed and the regular price is restored. Increasing quantity updates the tier and label automatically
5. The bulk discount applies per line item, not per cart total
6. Example: Adding 48 bags (1 pallet) shows "1 Pallet — Save 4%". Ordering 960+ (full truck) shows "Full Truck — Save 10%"

---

## Functional Requirements

| ID | Requirement |
|----|-------------|
| **F1** | Product detail modal opens when a catalog card is clicked, showing full description, price, unit, stock level, and "Frequently Ordered Together" recommendations |
| **F2** | "Frequently Ordered Together" shows 2-3 items from the same or complementary categories, with "Add" buttons |
| **F3** | Quantity presets display per-category quick buttons (e.g., 1 / 48 / 960 for Feed) on cards and in the detail modal |
| **F4** | "Buy Again" button on each line item in order history adds that item to the cart |
| **F5** | "Order Again" button on each order card adds all items from that order to the cart |
| **F6** | Order status tracked as Submitted → Processing → Shipped → Delivered with a visual progress bar |
| **F7** | Favorites persisted per farm in localStorage; toggle via heart icon on cards, modal, and catalog |
| **F8** | Favorites page accessible from sub-nav, showing saved items with add-to-cart |
| **F9** | Farm dashboard banner shows recent orders, quick reorder, and low-stock alerts |
| **F10** | Multi-farm cart preserves items per farm; checkout groups items by farm and creates separate orders |
| **F11** | Responsive mobile layout: hamburger menu, single-column grid, full-screen modals, large touch targets |
| **F12** | Dark mode toggle in header, persisted in localStorage |
| **F13** | Toast notifications for add-to-cart, order placed, favorites toggled — auto-dismiss after 3s |
| **F14** | Admin Orders tab: view all orders, update status, filter by farm/status, export to CSV |
| **F15** | Stock quantity on each supply item; admin can edit; catalog shows In Stock / Low Stock / Out of Stock |
| **F16** | Out-of-stock items hide the "Add to Cart" button and instead show a **"Reserve" button** (outline/secondary style). Clicking "Reserve" adds the item to a reservation list for that farm |
| **F17** | Admin announcement system: create/edit/delete banner, choose severity (info/warning/alert) |
| **F18** | Announcement banner displays at top of all pages; dismissible per session |
| **F19** | Interactive how-to tutorial with spotlight overlay, step-by-step tooltips, skip/replay capability |
| **F20** | Tutorial covers: farm selection, catalog browse, add to cart, checkout, orders, favorites, dark mode |
| **F21** | Schedule button available on catalog cards and product detail modal |
| **F22** | Scheduling dialog allows selection of frequency (Weekly / Bi-Weekly / Monthly), quantity, and start date |
| **F23** | Scheduled items displayed on a dedicated "My Schedule" page at regular price |
| **F25** | Scheduled items marked with a "Schedule" badge on catalog cards; schedule is persisted per farm in localStorage |
| **F26** | Bulk quantity discount applied per line item using incremental tiers: 1–9 = 0%, 10–24 = 2%, 25–47 = 3%, 48–95 = 4% (1 Pallet), 96–479 = 6% (2+ Pallets), 480–959 = 8% (10+ Pallets), 960+ = 10% (Full Truck, max). Applies in cart, bulk order, and schedule |
| **F27** | Bulk discount shown as strikethrough original price with green discounted price and a **tier-specific label** matching the applicable tier (e.g., "Bulk Save 2%", "1 Pallet — Save 4%", "Full Truck — Save 10%") |
| **F28** | Reserve button on out-of-stock items opens a simple confirmation dialog (quantity + farm). Reserved items are saved per farm in localStorage. A **"Reserved" badge** appears on the catalog card after reserving |
| **F29** | Reservations have a dedicated **"Reservations" page accessible from the sub-nav** with a badge/count showing active reservations. The page displays: item name, quantity reserved, date reserved, and **status** (Pending Restock → Back in Stock → Ready to Order). When status changes to "Back in Stock", a **notification badge** appears on the Reservations nav item (like the cart badge) and the item row highlights green with an **"Add to Cart"** button to convert the reservation into a purchase. Users can cancel reservations from this page |
| **F30** | When an admin restocks an item (updates stock from 0 to >0 in the Admin Supplies tab), any reservations for that item automatically update their status to "Back in Stock" |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NF1** | Entire application remains in a single self-contained HTML file (inline CSS + JS, no external dependencies or build tools) |
| **NF2** | All state persisted via localStorage (farms, supplies, orders, favorites, cart, preferences, stock levels, announcements) |
| **NF3** | Page load under 1 second on a modern browser |
| **NF4** | Responsive design: functional at 320px–1920px viewport widths |
| **NF5** | Accessible: keyboard navigable modals (Esc to close, Tab trapping), sufficient color contrast in both light and dark mode |
| **NF6** | No external network requests — fully offline capable |
| **NF7** | HTML output properly escaped to prevent XSS (existing `esc()` function maintained) |
| **NF8** | CSV export generates a valid RFC 4180 CSV file via Blob download |

---

## Seed Data

- **80+ farms** already embedded in DEFAULT_FARMS (real Seaboard farm data)
- **15 supply items** across Feed, Equipment, Health, Maintenance, Supplies, Feed Additive categories
- **Stock levels** to be added: randomized between 0–500 per item (with 1-2 items set to 0 for Out of Stock demo, 2-3 set to ≤10 for Low Stock demo)
- **Sample orders** — none by default (users create via the UI)
- **Sample announcement** — one default info-type announcement: "Welcome to FarmSupply v2! Check out the new features — click the ? icon for a guided tour."
- **Sample scheduled items** — 2-3 pre-populated scheduled items for the first farm for demo purposes (e.g., Feed on Weekly, Health product on Monthly)

---

## Out of Scope

- Server-side backend (Node.js / Express) — all functionality is client-side only
- User authentication / login — the app uses role switching (farm-user / admin) without real auth
- Real payment processing
- Email/SMS notifications
- Real-time multi-user sync
- Image uploads for products (emoji icons continue to serve as visual placeholders)
- Splitting the application across multiple files

---

## Success Criteria

| # | Criterion |
|---|-----------|
| S1 | A user can click any supply card and see a detail modal with recommendations |
| S2 | A user can reorder items from past orders with one click |
| S3 | Order statuses visually progress through 4 stages |
| S4 | Favorites persist per farm and are accessible from the nav |
| S5 | Switching farms preserves the previous farm's cart items |
| S6 | The app is usable on a 375px mobile viewport (iPhone SE) |
| S7 | Dark mode toggles correctly and persists |
| S8 | Toast notifications appear for all specified actions |
| S9 | Admin can manage orders, update statuses, and export CSV |
| S10 | Stock levels display on catalog cards and admin can edit them |
| S11 | Announcement banner appears and is dismissible |
| S12 | Tutorial guide walks through all major features with spotlight highlights |
| S13 | All features work within a single HTML file with no server |
| S14 | A user can schedule a product with a frequency and see the regular price on the schedule page |
| S15 | Ordering 10+ of any item shows the appropriate bulk discount tier (2%–10%) with strikethrough original price |
| S16 | Out-of-stock items show a "Reserve" button, and reserved items appear in the user's reservations list with status and date |
| S17 | When an admin restocks a previously out-of-stock item, the user's reservation status updates to "Back in Stock" and the user can add it to cart directly from the reservations page |

---

## Open Questions

| # | Question | Default if unresolved |
|---|----------|-----------------------|
| OQ1 | Should the "Frequently Ordered Together" items be hand-curated or algorithm-based (e.g., same category)? | Same-category algorithm + complementary pairs for equipment/health |
| OQ2 | Should multi-farm cart show a combined "mega-checkout" or require farm-by-farm submission? | Grouped view with single "Submit All" button that generates per-farm orders |
| OQ3 | Should the tutorial auto-launch on first visit or only when the user clicks "?"? | Auto-launch on first visit, with ability to replay via ? icon |
