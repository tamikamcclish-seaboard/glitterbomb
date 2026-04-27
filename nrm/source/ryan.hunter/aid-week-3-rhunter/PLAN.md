# PLAN.md — FarmSupply Marketplace v2

**Project:** FarmSupply Marketplace v2  
**Phase:** 4 — Plan  
**Author:** ⚡ Developer  
**Date:** 2026-04-15  

---

## 1. Architecture Overview

### Single-File Architecture

The entire application lives in one `index.html` file structured as three blocks:

```
index.html
├── <style>    — All CSS (light mode, dark mode, responsive, new component styles)
├── <body>     — Static HTML skeleton (header, subnav, page containers, modals, overlays)
└── <script>   — All JavaScript (data constants, state, render functions, event handlers)
```

### Data Flow

```
DEFAULT_* constants (seed data)
  → localStorage (persistent store, keyed as sag_*)
    → In-memory arrays (farms, supplies, orders, cart, favorites, schedules, reservations, announcements)
      → render*() functions (build HTML strings via esc() for XSS safety)
        → DOM (innerHTML assignment)
          → User interaction (onclick/onchange handlers)
            → State mutation + saveData() → localStorage
              → Re-render affected section
```

### State Management Approach

- **Global mutable arrays** — `farms`, `supplies`, `orders`, `cart`, `favorites`, `schedules`, `reservations`, `announcements`, `userPrefs`
- **Per-farm cart** — `multiFarmCart` object keyed by farmId, replacing the current single `cart` array
- **Current session** — `currentFarmId`, `currentRole`, `currentPage`, `currentAdminTab` (not persisted beyond cart/prefs)
- **Persistence** — `saveData(key, data)` writes to `localStorage` via `sag_` prefix; `loadData(key, defaults)` reads back
- **Reactivity** — Manual: after any state change, call the relevant `render*()` function to update the DOM

### Existing Code Baseline

The current `index.html` (~1960 lines) provides:
- **Header + SubNav** — Logo, search, category filter, farm selector, cart badge, role toggle
- **Pages** — Catalog, Cart, Bulk Order, Orders, Admin (Farms tab, Supplies tab)
- **Data** — 80+ farms in `DEFAULT_FARMS`, 15 supplies in `DEFAULT_SUPPLIES`, 17 eligibility rules in `DEFAULT_RULES`
- **Functions** — `loadData`/`saveData`, `esc()`, `showPage()`, `renderCatalog()`, `renderCart()`, `renderOrders()`, `renderBulk()`, `renderAdmin*()`, `addToCart()`, `submitOrder()`
- **Styling** — `amz-*` CSS namespace, responsive breakpoint at 900px

All new features will **extend** the existing patterns — same naming conventions, same `esc()` escaping, same `render*()` → innerHTML approach.

---

## 2. Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Markup | HTML5 | Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<dialog>`) |
| Styling | CSS3 (inline `<style>`) | CSS custom properties for theming, media queries for responsive |
| Logic | JavaScript ES6 (inline `<script>`) | No modules, no imports, no build step |
| Storage | localStorage API | JSON serialization via `JSON.parse`/`JSON.stringify` |
| Export | Blob API + `URL.createObjectURL` | CSV file download |
| Dates | Native `Date` + `Intl.DateTimeFormat` | No date library |
| Frameworks | None | No React, no Vue, no jQuery, no Tailwind |
| Build Tools | None | No npm, no Vite, no Webpack |
| CDN/Network | None | Zero external requests (NF6) |

---

## 3. Component Design

### 3.A — Infrastructure: Dark Mode (F12, UJ8)

**CSS:**
- Add CSS custom properties (`:root` and `[data-theme="dark"]`) for all colors: backgrounds, text, borders, card surfaces, accent colors
- Replace all hardcoded color values in existing CSS with `var(--color-*)` references
- Add `transition: background-color 0.3s, color 0.3s` on `body` and major containers

```css
:root {
  --bg-primary: #f0f4f8; --bg-card: white; --bg-header: #1b3a4b;
  --text-primary: #1a2332; --text-secondary: #565959; --border: #ddd;
  --accent: #2a9d8f; --accent-hover: #238b7e; --cta: #e8734a;
}
[data-theme="dark"] {
  --bg-primary: #1a1a2e; --bg-card: #16213e; --bg-header: #0f0f23;
  --text-primary: #e0e0e0; --text-secondary: #a0a0a0; --border: #2a2a4a;
  --accent: #2a9d8f; --accent-hover: #34b8a8; --cta: #e8734a;
}
```

**HTML:** Add moon/sun toggle button in header (between help icon and cart).

**JS:**
- `toggleDarkMode()` — toggles `data-theme` attribute on `<html>`, saves to `userPrefs.darkMode`
- `initDarkMode()` — reads `userPrefs.darkMode` on load, applies theme

### 3.B — Infrastructure: Toast Notification System (F13, UJ9)

**CSS:**
- `.toast-container` — fixed position bottom-right (desktop) / bottom-center (mobile), z-index: 10000
- `.toast` — slide-in animation from right, background/icon variants for success/info/warning
- `@keyframes toast-in` / `toast-out` for enter/exit

**HTML:** Add `<div id="toast-container" class="toast-container"></div>` before `</body>`.

**JS:**
- `showToast(message, type='success', duration=3000)` — creates toast element, auto-removes after duration with fade-out animation
- Called from: `addToCart`, `submitOrder`, `toggleFavorite`, `confirmSchedule`, `confirmReserve`, `adminUpdateStatus`

### 3.C — Product Detail Modal (F1, F2, UJ1)

**CSS:**
- `.modal-overlay` — fixed full-screen dimmed backdrop (#00000080), z-index: 5000
- `.modal-content` — centered 600px card (desktop), full-screen (mobile)
- `.modal-close` — X button top-right
- `.freq-ordered` — horizontal scrollable row of mini-cards

**HTML:** Add `<div id="modal-overlay" class="modal-overlay hidden"></div>` to body.

**JS:**
- `openProductDetail(supplyId)` — builds modal content: icon, name, category, price, stock badge, full description, quantity presets, add-to-cart button, favorite toggle, schedule button, and "Frequently Ordered Together" section
- `closeModal()` — hides overlay, returns focus to trigger element
- `getFrequentlyOrdered(supplyId)` — returns 2-3 items from same category + complementary pairs (Feed↔Feed Additive, Health↔Health, Equipment↔Maintenance)
- Keyboard: Escape closes modal; Tab trapped within modal (focus-trap utility)
- Mobile: full-screen takeover with `← Back` button instead of X

### 3.D — Quantity Presets (F3, UJ14)

**CSS:**
- `.qty-presets` — flex row of small buttons
- `.qty-preset-btn` — compact button, highlight when matching current qty

**JS:**
- `CATEGORY_PRESETS` constant:
  ```js
  { Feed: [{label:'1 bag',qty:1},{label:'1 pallet (48)',qty:48},{label:'1 truck (960)',qty:960}],
    Equipment: [{label:'1',qty:1},{label:'5',qty:5},{label:'10',qty:10}],
    Health: [{label:'1',qty:1},{label:'5',qty:5},{label:'10',qty:10}],
    Maintenance: [{label:'1',qty:1},{label:'5',qty:5},{label:'10',qty:10}],
    'Feed Additive': [{label:'1 bag',qty:1},{label:'1 pallet (48)',qty:48},{label:'1 truck (960)',qty:960}],
    Supplies: [{label:'1',qty:1},{label:'5',qty:5},{label:'10',qty:10}] }
  ```
- `renderPresets(supplyId, category)` — returns HTML for preset buttons
- `applyPreset(supplyId, qty)` — sets quantity input value, highlights active preset
- Integrated into: catalog cards and product detail modal

### 3.E — Bulk Tiered Discounts (F26, F27, UJ16)

**CSS:**
- `.discount-display` — inline element showing strikethrough + green price + tier label
- `.price-original` — strikethrough text (`text-decoration: line-through; color: #999`)
- `.price-discounted` — green text, bold
- `.discount-label` — small badge/tag (e.g., "Bulk Save 2%", "Full Truck — Save 10%")

**JS:**
- `DISCOUNT_TIERS` constant:
  ```js
  [{min:1,max:9,pct:0,label:''},{min:10,max:24,pct:2,label:'Bulk Save 2%'},
   {min:25,max:47,pct:3,label:'Bulk Save 3%'},{min:48,max:95,pct:4,label:'1 Pallet — Save 4%'},
   {min:96,max:479,pct:6,label:'2+ Pallets — Save 6%'},{min:480,max:959,pct:8,label:'10+ Pallets — Save 8%'},
   {min:960,max:Infinity,pct:10,label:'Full Truck — Save 10%'}]
  ```
- `getDiscountTier(qty)` — returns matching tier object
- `calcDiscountedPrice(price, qty)` — returns `{original, discounted, savings, tier}`
- `renderDiscountDisplay(price, qty)` — returns HTML with strikethrough + discounted price + label
- Integrated into: cart line items, bulk order page, product detail modal qty change, schedule page

### 3.F — Favorites (F7, F8, UJ4)

**CSS:**
- `.fav-btn` — heart icon button (outline `♡` / filled `♥`)
- `.fav-btn.active` — filled heart, accent color

**HTML:** Add "Favorites ♥" nav link in subnav. Add `<div id="page-favorites" class="hidden">` page container.

**JS:**
- `favorites` — object keyed by farmId, each value an array of supplyIds: `{ "farm-643": ["supply-1","supply-8"], ... }`
- `toggleFavorite(supplyId)` — add/remove from current farm's favorites, save, show toast
- `isFavorite(supplyId)` — checks current farm's list
- `renderFavorites()` — shows favorited items as cards with add-to-cart (reuses card rendering)
- Favorite heart shown on: catalog cards, product detail modal, favorites page
- Show page in navigation: `showPage('favorites')`

### 3.G — Farm Dashboard (F9, UJ5)

**CSS:**
- `.farm-dashboard` — grid with 3 columns (recent orders, quick reorder, low-stock alerts)
- `.dashboard-section` — card with header and content
- `.dashboard-alert` — warning-styled row for low-stock items

**HTML:** Replaces/extends the existing `#catalog-banner` div content.

**JS:**
- `renderDashboard(farm)` — called at top of `renderCatalog()`
  - **Recent Orders** — last 3 orders for this farm from `orders` array
  - **Quick Reorder** — most-ordered items across all farm orders (top 3 by frequency)
  - **Low Stock Alerts** — supplies with `stock <= 10` that the farm has ordered before
- Quick reorder buttons call `addToCart()` with qty 1

### 3.H — Multi-Farm Cart (F10, UJ6)

**CSS:**
- `.cart-farm-group` — bordered section with farm name header and subtotal footer
- `.cart-farm-divider` — visual separator between farm groups

**JS:**
- **Replace** the single `cart` array with `multiFarmCart` object: `{ "farm-643": [{...items}], "farm-952": [{...items}] }`
- `getCartForFarm(farmId)` — returns items array for a specific farm
- `getAllCartItems()` — returns all items across all farms (for badge count)
- `addToCart(supplyId)` — adds to `multiFarmCart[currentFarmId]`
- `onFarmChange(farmId)` — **no longer clears cart** (key behavioral change from v1)
- `renderCart()` — groups items by farm, shows per-farm subtotals, grand total, single "Submit All Orders" button
- `submitOrder()` — iterates each farm group, creates one order per farm
- `multiFarmCart` persisted to localStorage (`sag_multiFarmCart`)

### 3.I — Order Status Tracking (F6, UJ3) + Reorder (F4, F5, UJ2)

**CSS:**
- `.status-bar` — flex row of 4 steps with connecting lines
- `.status-step` — circle + label; `.status-step.completed` green filled; `.status-step.current` green ring; `.status-step.pending` gray
- `.btn-buy-again` / `.btn-order-again` — compact action buttons per line item / per order

**HTML:** Renders within existing `#orders-content`.

**JS:**
- `ORDER_STATUSES` constant: `['Submitted','Processing','Shipped','Delivered']`
- `renderStatusBar(currentStatus)` — returns progress bar HTML with appropriate step states
- `buyAgain(supplyId)` — adds item qty 1 to current farm cart, shows toast
- `orderAgain(orderId)` — adds all items from order to cart, shows toast with count
- **Data model change:** orders already have `status: 'submitted'`; no structural change needed, just rendering enhancements

### 3.J — Stock Levels (F15, F16, UJ11) + Reserve System (F28, F29, F30)

**CSS:**
- `.stock-badge` — inline badge: `.stock-in` (green), `.stock-low` (yellow/orange), `.stock-out` (red)
- `.btn-reserve` — orange outline button
- `.reserved-badge` — orange outline badge showing "🔒 Reserved"

**HTML:** Add "Reservations" nav link in subnav (with badge count). Add `<div id="page-reservations" class="hidden">` page container.

**JS:**
- **Data model change:** Add `stock` field to each supply in `DEFAULT_SUPPLIES` (randomized 0–500, with 1-2 at 0, 2-3 at ≤10)
- `getStockStatus(stock)` — returns `{label, cssClass}`: 'In Stock' (>10), 'Low Stock' (1-10), 'Out of Stock' (0)
- `renderStockBadge(stock)` — returns colored badge HTML
- `openReserveDialog(supplyId)` — shows confirmation modal with qty input
- `confirmReserve(supplyId, qty)` — adds to `reservations[currentFarmId]`, shows toast
- `reservations` — object keyed by farmId: `{ "farm-643": [{supplyId, qty, date, status:'Pending Restock'}] }`
- `renderReservations()` — shows reserved items with status, cancel button, and "Add to Cart" when status is "Back in Stock"
- **Admin restock trigger:** when admin edits stock from 0 to >0, iterate all reservations for that supply and update status to "Back in Stock"
- Out-of-stock cards: hide Add to Cart, show Reserve button; if already reserved, show "🔒 Reserved" badge

### 3.K — Scheduling (F21-F25, UJ15)

**CSS:**
- `.schedule-badge` — small 📅 icon/badge on catalog cards for scheduled items
- `.schedule-dialog` — modal with frequency selector, qty presets, date picker
- `.schedule-table` — table of active schedules with action buttons
- `.schedule-paused` — grayed-out row style

**HTML:** Add "📅 My Schedule" nav link in subnav. Add `<div id="page-schedule" class="hidden">` page container.

**JS:**
- `schedules` — object keyed by farmId: `{ "farm-643": [{id, supplyId, frequency, qty, startDate, status:'active'|'paused', createdAt}] }`
- `openScheduleDialog(supplyId, existingScheduleId?)` — builds schedule modal with frequency radio buttons (Weekly, Bi-Weekly, Monthly), qty presets, date input
- `confirmSchedule(supplyId, frequency, qty, startDate)` — saves schedule, shows toast
- `editSchedule(scheduleId)` — opens dialog pre-filled
- `pauseSchedule(scheduleId)` / `resumeSchedule(scheduleId)` — toggles status
- `cancelSchedule(scheduleId)` — removes after confirmation
- `getNextDeliveryDate(startDate, frequency)` — calculates next delivery from start + frequency
- `renderSchedule()` — table of schedules with item info, frequency, qty, price (with bulk discount if qty ≥ 10), next delivery, actions
- Schedule badge on catalog cards: check if current farm has an active schedule for that item
- **Seed data:** 2-3 sample schedules for first farm

### 3.L — Admin Order Management (F14, UJ10)

**CSS:**
- `.admin-filter-bar` — row with farm dropdown, status dropdown, export button
- `.admin-status-select` — styled dropdown for status changes

**HTML:** Add "Orders" tab button to admin tabs. Add "Announcements" tab button.

**JS:**
- `renderAdminOrders(container)` — table of all orders with: Order #, Farm, Date, Total, Status dropdown, View details
- `adminUpdateStatus(orderId, newStatus)` — updates order status, shows toast, triggers reservation status update if restock
- `adminFilterOrders(farmFilter, statusFilter)` — re-renders filtered table
- `exportOrdersCSV()` — generates RFC 4180 CSV via Blob, triggers download; sanitizes cells starting with `=`, `+`, `-`, `@` by prefixing with tab character

### 3.M — Announcement Banner (F17, F18, UJ12)

**CSS:**
- `.announcement-bar` — fixed top bar below header (info=blue, warning=orange, alert=red)
- `.announcement-bar .dismiss` — X button to close

**HTML:** Add `<div id="announcement-banner" class="announcement-bar hidden"></div>` between header and main content.

**JS:**
- `announcements` — array in localStorage: `[{id, message, type:'info'|'warning'|'alert', active:true, createdAt}]`
- `renderAnnouncement()` — shows first active announcement; hides if dismissed (sessionStorage check)
- `dismissAnnouncement(id)` — saves dismissed ID to sessionStorage, hides banner
- `renderAdminAnnouncements(container)` — form to create/edit/delete announcements with type selector and live preview
- **Seed data:** One default info announcement: "Welcome to FarmSupply v2! Check out the new features — click the ? icon for a guided tour."

### 3.N — Responsive Mobile (F11, UJ7)

**CSS:**
- Add breakpoints: `@media (max-width: 768px)` and `@media (max-width: 480px)`
- Hamburger menu: `.hamburger-menu` slide-in drawer from left
- Single-column grid on mobile: `.amz-grid { grid-template-columns: 1fr }`
- Full-screen modals on mobile: `.modal-content { width: 100%; height: 100%; border-radius: 0 }`
- Compact header: hide search bar inline, show as expandable row
- Touch targets: minimum 44×44px on all interactive elements
- Cart sidebar stacks below items on mobile (already partially done at 900px breakpoint)

**HTML:** Add hamburger button in header (mobile only). Add slide-in nav drawer.

**JS:**
- `toggleMobileMenu()` — toggles hamburger drawer visibility
- Close drawer on nav link click or backdrop tap
- Auto-close drawer on viewport resize above 768px

### 3.O — Tutorial Guide (F19, F20, UJ13)

**CSS:**
- `.tutorial-overlay` — fixed full-screen semi-transparent backdrop, z-index: 9000
- `.tutorial-spotlight` — cutout highlight around target element (box-shadow: 0 0 0 9999px rgba(0,0,0,0.7))
- `.tutorial-tooltip` — positioned tooltip card with step info, inline visual, prev/next/skip buttons
- `.tutorial-step-indicator` — step dots (1 of 9)

**HTML:** Add `<div id="tutorial-overlay" class="tutorial-overlay hidden"></div>`. Add `?` help icon in header.

**JS:**
- `TUTORIAL_STEPS` — array of 9 steps, each with: `{title, description, targetSelector, position, visualHtml}`
  1. Select Your Farm — targets farm selector
  2. Browse the Catalog — targets supply grid
  3. Add to Cart — targets first add-to-cart button
  4. View Cart & Checkout — targets cart button
  5. Track Your Orders — targets orders nav
  6. Favorites — targets favorites nav
  7. Dark Mode — targets dark mode toggle
  8. Admin Features — targets admin nav
  9. Schedule Deliveries — targets schedule nav
- `startTutorial()` — positions spotlight + tooltip for step 1
- `nextStep()` / `prevStep()` — move through steps
- `endTutorial()` — hides overlay, marks complete in `userPrefs.tutorialCompleted`
- Auto-launch on first visit if `!userPrefs.tutorialCompleted`
- Each tooltip includes a 300×180px inline HTML/CSS mini-mockup visual

---

## 4. Data Model

### 4.1 Supply Items (Enhanced)

```js
{
  id: "supply-1",
  name: "Sow Gestation Feed",
  description: "Specialized feed formulated for gestating sows...",
  category: "Feed",
  unit: "50lb bag",
  pricePerUnit: 26.99,
  stock: 245          // NEW: integer, 0 = out of stock
}
```

Stock values for seed data:
- 2 items at `0` (out of stock) — e.g., supply-13 Manure Lagoon Treatment, supply-14 Transport Loading Chute
- 3 items at `≤10` (low stock) — e.g., supply-8 at 7, supply-9 at 4, supply-6 at 10
- Remaining items: randomized 50–500

### 4.2 Orders (Enhanced)

```js
{
  id: "order-1713200000001",
  farmId: "farm-643",
  farmName: "Kessenich Red",
  items: [
    { supplyItemId: "supply-1", name: "Sow Gestation Feed", quantity: 48,
      unit: "50lb bag", pricePerUnit: 26.99, lineTotal: 1295.52, category: "Feed" }
  ],
  total: 1295.52,
  status: "Submitted",      // CHANGED: capitalized to match constants, supports 4 statuses
  createdAt: "2026-04-15T10:30:00.000Z"
}
```

### 4.3 Multi-Farm Cart

```js
// sag_multiFarmCart
{
  "farm-643": [
    { supplyItemId: "supply-1", name: "Sow Gestation Feed", unit: "50lb bag",
      pricePerUnit: 26.99, quantity: 48, category: "Feed" }
  ],
  "farm-952": [
    { supplyItemId: "supply-8", name: "Swine Respiratory Vaccine", unit: "10-dose vial",
      pricePerUnit: 54.99, quantity: 10, category: "Health" }
  ]
}
```

### 4.4 Favorites (Per-Farm)

```js
// sag_favorites
{
  "farm-643": ["supply-1", "supply-8", "supply-5"],
  "farm-952": ["supply-3"]
}
```

### 4.5 Schedules (Per-Farm)

```js
// sag_schedules
{
  "farm-643": [
    {
      id: "sched-1713200000001",
      supplyId: "supply-1",
      frequency: "Monthly",     // "Weekly" | "Bi-Weekly" | "Monthly"
      qty: 48,
      startDate: "2026-04-22",
      status: "active",         // "active" | "paused"
      createdAt: "2026-04-15T10:30:00.000Z"
    }
  ]
}
```

### 4.6 Reservations (Per-Farm)

```js
// sag_reservations
{
  "farm-643": [
    {
      id: "res-1713200000001",
      supplyId: "supply-13",
      qty: 2,
      dateReserved: "2026-04-15",
      status: "Pending Restock"   // "Pending Restock" | "Back in Stock"
    }
  ]
}
```

### 4.7 Announcements

```js
// sag_announcements
[
  {
    id: "ann-1",
    message: "Welcome to FarmSupply v2! Check out the new features — click the ? icon for a guided tour.",
    type: "info",               // "info" | "warning" | "alert"
    active: true,
    createdAt: "2026-04-15T00:00:00.000Z"
  }
]
```

### 4.8 User Preferences

```js
// sag_userPrefs
{
  darkMode: false,
  tutorialCompleted: false
}
```

---

## 5. localStorage Schema

| Key | Shape | Description |
|-----|-------|-------------|
| `sag_version` | `string` | Version tag for cache-busting data resets (e.g., `"pig-farm-v5-marketplace"`) |
| `sag_farms` | `Farm[]` | All farm records |
| `sag_supplies` | `Supply[]` | All supply items (now with `stock` field) |
| `sag_rules` | `Rule[]` | Eligibility rules |
| `sag_orders` | `Order[]` | All orders across all farms |
| `sag_multiFarmCart` | `{ [farmId]: CartItem[] }` | Cart items grouped by farm |
| `sag_favorites` | `{ [farmId]: string[] }` | Supply IDs favorited per farm |
| `sag_schedules` | `{ [farmId]: Schedule[] }` | Scheduled recurring orders per farm |
| `sag_reservations` | `{ [farmId]: Reservation[] }` | Reserved out-of-stock items per farm |
| `sag_announcements` | `Announcement[]` | Admin-managed announcements |
| `sag_userPrefs` | `UserPrefs` | Dark mode + tutorial state |

**Session-only storage:**

| Key | Shape | Description |
|-----|-------|-------------|
| `sag_dismissed_announcements` | `string[]` | Announcement IDs dismissed this session (sessionStorage) |

**Version bump strategy:** Update `sag_version` from `pig-farm-v4-amazon` to `pig-farm-v5-marketplace` on v2 release. The existing `resetForPigFarmUpdate()` pattern clears old data and lets new defaults with `stock` fields load.

---

## 6. Security

### XSS Prevention
- **All dynamic content** rendered via `esc()` function (already exists and works correctly — creates a text node, reads innerHTML)
- **No raw innerHTML** with user-supplied strings — every user-visible value (farm names, supply names, descriptions, announcement messages) passes through `esc()`
- **No `eval()`** — no dynamic code execution
- **Event handlers** use function calls with ID parameters (string-safe), not inline user content
- **Quantity inputs** parsed via `parseInt()` with `Math.max(1, ...)` floor — no string injection via numeric fields

### CSV Injection Prevention
- CSV export function sanitizes all cell values: if a value starts with `=`, `+`, `-`, `@`, prefix with a tab character (`\t`)
- All string values quote-wrapped per RFC 4180 (double-quote enclosure, escaped internal quotes)

### Content Security Policy
- No inline event handlers in HTML attributes (all `onclick` handlers call named global functions — this is acceptable for a single-file app with no CSP header)
- No external scripts or stylesheets
- No `fetch`, `XMLHttpRequest`, or `WebSocket` calls

### Input Validation
- Numeric inputs: `parseInt`/`parseFloat` with NaN checks and min-value enforcement
- String inputs: trimmed, empty-checked before persistence
- Date inputs: validated as parseable dates before saving schedules

---

## 7. Testing Strategy

### Manual Testing Checklist

**Per Feature:**

| Feature | Test Cases |
|---------|------------|
| Dark Mode | Toggle on/off; refresh page (persists); all text readable; contrast OK on cards, modals, badges |
| Toast Notifications | Add to cart → toast appears; submit order → toast; toggle favorite → toast; auto-dismisses after 3s |
| Product Detail Modal | Click card → modal opens; shows name, price, stock, description; close via X, Escape, backdrop click |
| Frequently Ordered Together | Modal shows 2-3 related items; "Add" button works; items are same/complementary category |
| Quantity Presets | Feed cards show 1/48/960; Equipment shows 1/5/10; clicking preset fills qty input |
| Bulk Discounts | Add 10 items → see 2% discount; add 48 → 4% "1 Pallet"; labels update dynamically; under 10 → no discount |
| Favorites | Click heart → filled + toast; refresh → persists; switch farm → separate list; Favorites page shows items |
| Farm Dashboard | Select farm with orders → see recent orders + quick reorder; low-stock alerts for commonly-ordered items |
| Multi-Farm Cart | Add items for Farm A; switch to Farm B, add items; cart shows both groups; submit creates 2 orders |
| Order Status Tracking | Place order → status "Submitted"; admin changes to "Shipped" → progress bar updates |
| Reorder | Orders page shows Buy Again per item and Order Again per order; both add to cart with toast |
| Stock Levels | Cards show In Stock/Low Stock/Out of Stock badges; out-of-stock hides Add to Cart, shows Reserve |
| Reservations | Reserve out-of-stock item → appears in Reservations; admin restocks → status updates to "Back in Stock" |
| Scheduling | Schedule dialog opens; set frequency/qty/date; appears on My Schedule page; edit/pause/cancel work |
| Admin Orders | Admin sees all orders; filter by farm/status; update status via dropdown; export CSV downloads file |
| Announcements | Admin creates announcement; banner shows with correct color; X dismisses (persists in session) |
| Responsive | Test at 375px (iPhone SE), 768px (iPad), 1024px, 1440px; hamburger menu on mobile; single-column grid |
| Tutorial | First visit → auto-start; spotlight highlights correct element; 9 steps navigate correctly; skip works; ? replays |

### localStorage State Verification

After each operation, verify via DevTools → Application → Local Storage:
- Cart items persist after page refresh
- Favorites survive farm switching and refresh
- Order statuses update correctly
- Dark mode preference persists
- Tutorial completion flag set after finishing

### Responsive Testing Breakpoints

| Breakpoint | Target |
|-----------|--------|
| 375px | iPhone SE — smallest target |
| 480px | Small phones — landscape |
| 768px | Tablets — hamburger/grid threshold |
| 1024px | Small desktop |
| 1440px | Standard desktop |
| 1920px | Wide desktop |

### Browser Compatibility

Test in: Chrome (primary), Firefox, Edge, Safari (macOS/iOS)

---

## 8. Implementation Order

Features are ordered by dependency (infrastructure first, then features that others build on):

| Phase | Feature | Deps | New Functions | Estimated Complexity |
|-------|---------|------|---------------|---------------------|
| **1** | **CSS custom properties + Dark mode** | None | `toggleDarkMode`, `initDarkMode` | Medium — touching all existing colors |
| **2** | **Toast notification system** | None | `showToast` | Low |
| **3** | **Data model updates** (stock fields, version bump, new localStorage keys) | None | Update `DEFAULT_SUPPLIES`, `resetForPigFarmUpdate`, new `loadData` calls | Low |
| **4** | **Stock levels + stock badges** | Phase 3 | `getStockStatus`, `renderStockBadge`, admin stock editing | Medium |
| **5** | **Reserve system** (out-of-stock reserve + reservations page) | Phase 4 | `openReserveDialog`, `confirmReserve`, `renderReservations`, admin restock trigger | Medium |
| **6** | **Product detail modal** | Phase 4 (stock badges) | `openProductDetail`, `closeModal`, focus-trap utility | Medium |
| **7** | **Frequently ordered together** | Phase 6 | `getFrequentlyOrdered` | Low |
| **8** | **Quantity presets** | Phase 6 | `CATEGORY_PRESETS`, `renderPresets`, `applyPreset` | Low |
| **9** | **Bulk tiered discounts** | Phase 8 | `DISCOUNT_TIERS`, `getDiscountTier`, `calcDiscountedPrice`, `renderDiscountDisplay` | Medium |
| **10** | **Favorites** (toggle + page) | Phase 2 (toasts) | `toggleFavorite`, `isFavorite`, `renderFavorites` | Medium |
| **11** | **Multi-farm cart** | Phase 2 (toasts) | Refactor `cart` → `multiFarmCart`, `getCartForFarm`, `getAllCartItems` | High — refactors core cart logic |
| **12** | **Farm dashboard** | Phase 4 (stock), Phase 11 (multi-farm context) | `renderDashboard` | Medium |
| **13** | **Order status tracking + reorder** | Phase 2 (toasts) | `renderStatusBar`, `buyAgain`, `orderAgain`, `ORDER_STATUSES` | Medium |
| **14** | **Scheduling** (dialog + page + badges) | Phase 8 (presets), Phase 9 (discounts) | `openScheduleDialog`, `confirmSchedule`, `renderSchedule`, schedule CRUD | High |
| **15** | **Admin enhancements** (orders tab, announcements tab, CSV export) | Phase 13 (order statuses) | `renderAdminOrders`, `adminUpdateStatus`, `exportOrdersCSV`, `renderAdminAnnouncements` | High |
| **16** | **Announcement banner** | Phase 15 (admin announcements) | `renderAnnouncement`, `dismissAnnouncement` | Low |
| **17** | **Responsive mobile polish** (hamburger menu, full-screen modals, breakpoints) | All above | `toggleMobileMenu`, CSS breakpoints | Medium |
| **18** | **Tutorial guide** | Phase 17 (responsive, all features visible) | `TUTORIAL_STEPS`, `startTutorial`, `nextStep`, `endTutorial` | High |
| **19** | **Seed data** (sample schedules, sample announcement) | Phase 14, Phase 16 | Update `DEFAULT_*` constants | Low |
| **20** | **Final polish** (accessibility audit, contrast check, keyboard nav, ARIA) | All above | ARIA attributes, focus management, landmark roles | Medium |

---

## 9. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|------|--------|-----------|------------|
| **localStorage size limit (~5MB)** | Data loss if exceeded | Low — 80 farms + 15 supplies + orders = ~200KB max | Monitor with `navigator.storage.estimate()` if available; warn user if approaching 4MB |
| **Single-file maintainability at 3000+ lines** | Hard to navigate, merge conflicts | High — expected to reach 3500-4000 lines | Organized with clear section headers (`// ═══ SECTION NAME ═══`), alphabetical function ordering within sections, descriptive function names |
| **Browser compatibility** | Features may not work in older browsers | Low — ES6 is widely supported | Avoid bleeding-edge APIs (no `structuredClone`, no `Array.at`); use polyfill-safe patterns |
| **CSS custom property adoption** | All existing hardcoded colors must be replaced | Medium — tedious but mechanical | Do this first (Phase 1) to avoid rework; systematic find-and-replace |
| **Multi-farm cart refactor** | Breaking existing cart functionality | Medium — central feature touch | Implement with backward compatibility; migrate existing `cart` array to `multiFarmCart` structure on version bump |
| **Performance at 80+ farms** | Farm selector dropdown slow on mobile | Low — 80 options is manageable | Already has search-filter mechanism; no additional mitigation needed |
| **Tutorial positioning** | Spotlight/tooltip may misposition on different viewport sizes | Medium | Use `getBoundingClientRect()` for dynamic positioning; recalculate on resize; fallback to centered tooltip if element not visible |
| **Date handling for schedules** | Timezone inconsistencies | Low — all client-side, same timezone | Use `toISOString()` for storage, `toLocaleDateString()` for display; no cross-timezone concerns |

---

## 10. Decision Log

| # | Decision | Options Considered | Chosen | Rationale |
|---|----------|--------------------|--------|-----------|
| D1 | Color theming approach | A) CSS classes per element; B) CSS custom properties on `:root` | B — CSS custom properties | One toggle switches all colors; cleaner, less CSS duplication; works in all modern browsers |
| D2 | Multi-farm cart storage | A) Separate localStorage key per farm; B) Single object keyed by farmId | B — Single object | One read/write operation; atomic saves; simpler version management |
| D3 | Modal implementation | A) Hidden `<div>` always in DOM; B) Dynamically create on open | B — Dynamic creation | Avoids stale content; simpler state management; content always fresh |
| D4 | Frequently ordered algorithm | A) Hand-curated pairs; B) Same-category + complementary mapping | B — Algorithm-based | Scales with new supplies without manual mapping; complementary pairs (Feed↔Feed Additive) as enhancement |
| D5 | Toast position on mobile | A) Bottom-right; B) Bottom-center full-width | B — Bottom-center on mobile | Avoids obscuring action buttons; more visible on small screens |
| D6 | Discount application scope | A) Per cart total; B) Per line item | B — Per line item | Matches SPEC F26 ("per line item"); simpler calculation; more transparent to user |
| D7 | Tutorial auto-launch | A) Always on first visit; B) Only via ? icon | A — Auto-launch first visit | Matches SPEC UJ13; ?? can replay anytime; completion flag prevents repeated launches |
| D8 | Schedule pricing display | A) Show discounted price in schedule; B) Show regular price with bulk discount when applicable | B — Regular price with bulk discount | SPEC says "regular price" on schedule page, but F26 says discount "applies in cart, bulk order, and schedule"; show bulk discount when qty qualifies |
| D9 | Reservation status updates | A) Poll-based (check on page load); B) Trigger-based (update when admin changes stock) | B — Trigger-based | Admin stock edit immediately updates reservation statuses; no polling overhead |
| D10 | CSV export sanitization | A) Tab-prefix dangerous cells; B) Quote-wrap all cells | A + B — Both | Tab-prefix for formula injection prevention; quote-wrap per RFC 4180 for correctness |
| D11 | Farm dashboard collapsibility (PROTOTYPE.md Q1) | A) Always visible; B) Collapsible | A — Always visible | Dashboard is the primary differentiator for v2 UX; collapsing hides key information |
| D12 | Multi-farm checkout (PROTOTYPE.md Q3) | A) Single "Checkout All" button; B) Per-farm checkout | A — Single button | Matches SPEC UJ6 ("Submitting creates one order per farm") with single action; fewer clicks for regional managers |
| D13 | Favorites scope (PROTOTYPE.md Q4) | Per-farm (SPEC says per-farm) | Per-farm | Matches SPEC F7 explicitly |
| D14 | Low-stock threshold (PROTOTYPE.md Q7) | A) Fixed ≤10; B) Admin-configurable | A — Fixed ≤10 | SPEC defines ≤10 as low stock; admin configurability is scope creep for a training week prototype |

---

*Plan created by ⚡ Developer — 10 sections, 20 implementation phases, 14 decisions logged.*
