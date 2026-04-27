# PROTOTYPE.md — FarmSupply Marketplace v2

**Project:** FarmSupply Marketplace v2  
**Phase:** 2 — Rapid Prototype  
**Author:** 🎨 Designer  
**Date:** 2026-04-15  

---

## 1. Screen Inventory

| # | Screen | Purpose | User Journey | Desktop | Mobile |
|---|--------|---------|--------------|---------|--------|
| S1 | Catalog (with Farm Dashboard) | Browse supplies grid with dashboard banner showing recent orders, quick reorder, low-stock alerts | UJ1, UJ5, UJ14 | Grid + sidebar filters | Single column, no sidebar |
| S2 | Product Detail Modal | Full item info, stock status, quantity presets, frequently ordered together | UJ1, UJ14 | Centered modal 600px | Full-screen modal |
| S3 | Cart (Multi-Farm) | Items grouped by farm, separate subtotals, checkout per farm | UJ6 | Two-column (items + sidebar) | Stacked single column |
| S4 | Orders (with Status Tracking) | Order history with progress bar, Buy Again / Order Again | UJ2, UJ3 | Order cards, full width | Stacked cards |
| S5 | Favorites | Saved items per farm with quick add-to-cart | UJ4 | Grid layout | Single column |
| S6 | Bulk Order | Multi-item order form with dropdowns | Existing | Form rows | Stacked form |
| S7 | Admin Panel — Farms Tab | Farm CRUD table | Existing | Data table | Horizontal scroll table |
| S8 | Admin Panel — Supplies Tab | Supply CRUD with stock level editing | UJ11 | Data table + stock column | Horizontal scroll |
| S9 | Admin Panel — Orders Tab | All orders, status update, CSV export, filter | UJ10 | Data table + filters | Stacked cards |
| S10 | Admin Panel — Announcements | Create/edit/delete announcement banner | UJ12 | Form + preview | Stacked form |
| S11 | Announcement Banner | Colored top bar, dismissible | UJ12 | Full-width bar | Full-width bar |
| S12 | Tutorial Overlay | Step-by-step spotlight guide | UJ13 | Overlay + tooltip | Overlay + tooltip |
| S13 | Toast Notifications | Slide-in confirmation messages | UJ9 | Bottom-right stack | Bottom-center full-width |
| S14 | My Schedule Page | Displays scheduled recurring items at regular price (with bulk discount for qty ≥ 10) and reservations section | UJ15 | Table layout | Stacked cards |
| S15 | Schedule Dialog Modal | Frequency/qty/date selector for scheduling a supply (no discount) | UJ15 | Centered modal 520px | Full-screen modal |
| S16 | Reserve Confirmation Dialog | Quantity input + confirm for out-of-stock items | UJ11, F16 | Centered modal 400px | Centered modal 95% width |

**Total: 16 screens/overlays**

---

## 2. User Flow

```mermaid
graph TD
    A[App Load] --> B{First Visit?}
    B -->|Yes| T[Tutorial Overlay]
    B -->|No| C[Catalog + Dashboard]
    T --> C
    
    C --> D[Product Detail Modal]
    D -->|Add to Cart| C
    D -->|Add Recommended| C
    D -->|Schedule| SD[Schedule Dialog Modal]
    SD -->|Confirm Schedule| K[My Schedule Page]
    
    C --> E[Cart - Multi-Farm]
    E -->|Checkout| F[Order Confirmation Toast]
    F --> C
    
    C --> G[Orders Page]
    G -->|Buy Again| C
    G -->|Order Again| E
    
    C --> H[Favorites Page]
    H -->|Add to Cart| E
    
    C --> K
    K -->|Edit Schedule| SD
    K -->|Pause/Cancel| K
    
    C --> I[Bulk Order Page]
    I -->|Submit| F
    
    C --> J[Admin Panel]
    J --> J1[Farms Tab]
    J --> J2[Supplies Tab]
    J --> J3[Orders Tab]
    J --> J4[Announcements Tab]
    J3 -->|Export CSV| J3
    
    C -.->|Dark Mode Toggle| C
    C -.->|Farm Selector| C
    C -.->|Help Icon| T
```

---

## 3. Screen Wireframes

### S1 — Catalog with Farm Dashboard (Desktop)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ 🐷 FarmSupply.seaboard │ Deliver to: Farm 643 │ [Search...] │ 🌙 │ ? │ Cart(3)│
├──────────────────────────────────────────────────────────────────────────┤
│ ☰ All Supplies │ Bulk Order │ Your Orders │ Favorites ♥ │ Admin │ [Farm ▾]│
├──────────────────────────────────────────────────────────────────────────┤
│ ⚠️ Welcome to FarmSupply v2! Click ? for a guided tour.           [X] │
├──────────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────────────────┐   │
│ │ 📊 Farm Dashboard — Kessenich Red (#643)                        │   │
│ │ ┌─────────────┐ ┌─────────────────┐ ┌───────────────────────┐   │   │
│ │ │ Recent Orders│ │ Quick Reorder   │ │ ⚠ Low Stock Alerts   │   │   │
│ │ │ Order #1042  │ │ [🌾 Feed +Cart] │ │ Vaccine A (5 left)   │   │   │
│ │ │ $2,340 3/15  │ │ [🔧 Parts+Cart] │ │ Bedding (8 left)     │   │   │
│ │ │ Order #1038  │ │ [💊 Vax +Cart]  │ │                       │   │   │
│ │ └─────────────┘ └─────────────────┘ └───────────────────────┘   │   │
│ └──────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│ Showing 15 supplies                                                    │
│ ┌─────────┐ ┌──────────────┬──────────────┬──────────────┬─────────┐  │
│ │ Filters │ │🌾            │🔧            │💊            │🧹       │  │
│ │         │ │ Premium Feed │ Gate Latch   │ Vaccine A    │ Bedding │  │
│ │ ○ All   │ │ Feed         │ Equipment    │ Health       │ Maint.  │  │
│ │ ○ Feed  │ │ $24.99/bag   │ $89.99/unit  │ $45.00/dose  │$12.99/  │  │
│ │ ○ Equip │ │ ●In Stock    │ ●Low Stock   │ ●In Stock    │●Out of  │  │
│ │ ○ Health│ │ ♡            │ ♡            │ ♡            │Stock    │  │
│ │ ○ Maint │ │[1][48][960]  │ [1] [5] [10] │ Qty:[__]     │♡        │  │
│ │ ○ Suppl │ │[▓▓ Add ▓▓▓] │ [▓▓ Add ▓▓▓] │ [▓▓ Add ▓▓▓] │[Notify] │  │
│ │ Sort By │ │              │              │              │         │  │
│ │ ○ Relev │ │              │              │              │         │  │
│ │ ○ Price │ │              │              │              │         │  │
│ │ ○ Name  │ │              │              │              │         │  │
│ │[▓Apply▓]│ │              │              │              │         │  │
│ └─────────┘ └──────────────┴──────────────┴──────────────┴─────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

### S1 — Catalog (Mobile 375px)

```
┌─────────────────────────┐
│ 🐷 FarmSupply │☰│🌙│?│🛒│
├─────────────────────────┤
│ [Search supplies...   ] │
├─────────────────────────┤
│ Farm: [Kessenich Red ▾] │
├─────────────────────────┤
│ ⚠️ Welcome to v2!   [X]│
├─────────────────────────┤
│ 📊 Farm Dashboard       │
│ Recent: #1042 $2,340    │
│ [Quick Reorder ▾]       │
│ ⚠ Vaccine A: 5 left    │
├─────────────────────────┤
│ [All▾] 12 of 15 results │
├─────────────────────────┤
│ ┌─────────────────────┐ │
│ │ 🌾  Premium Feed    │ │
│ │ Feed · $24.99/bag   │ │
│ │ ●In Stock    ♡      │ │
│ │ [1] [48] [960]      │ │
│ │ [▓▓▓ Add to Cart ▓▓]│ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 🔧  Gate Latch      │ │
│ │ Equip · $89.99/unit │ │
│ │ ●Low Stock   ♡      │ │
│ │ [1] [5] [10]        │ │
│ │ [▓▓▓ Add to Cart ▓▓]│ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

### S2 — Product Detail Modal (Desktop)

```
┌──────────────────────────────────────────────────┐
│                                    [X] Close     │
│  ┌────────────┐  Product Title                   │
│  │            │  Category: Feed                  │
│  │   🌾       │  ★★★★☆ (24 orders)              │
│  │   (icon)   │  ─────────────────────           │
│  │            │  $24.99 / bag                    │
│  └────────────┘  ●In Stock (245 available)       │
│                                                   │
│  Quantity Presets:                                │
│  [1 bag] [1 pallet (48)] [1 truck (960)]         │
│  Custom: [___]                                    │
│                                                   │
│  [▓▓▓▓▓ Add to Cart ▓▓▓▓▓]                      │
│  [▓▓▓▓▓ Buy Now ▓▓▓▓▓▓▓▓▓]                      │
│                                                   │
│  Full Description:                                │
│  Premium hog feed with balanced nutrition...      │
│                                                   │
│  ─────────────────────────────────                │
│  Frequently Ordered Together                      │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐      │
│  │🧪 Feed    │ │💊 Vaccine │ │🧹 Bedding │      │
│  │Additive   │ │ A         │ │Material   │      │
│  │$18.99     │ │$45.00     │ │$12.99     │      │
│  │[+ Add]    │ │[+ Add]    │ │[+ Add]    │      │
│  └───────────┘ └───────────┘ └───────────┘      │
└──────────────────────────────────────────────────┘
```

### S2 — Product Detail Modal (Mobile — Full Screen)

```
┌─────────────────────────┐
│ [← Back]    Product     │
├─────────────────────────┤
│         🌾              │
│    Premium Feed         │
│    Feed · ●In Stock     │
│                         │
│    $24.99 / bag         │
│    (245 available)      │
│                         │
│ [1 bag][48][960]        │
│ Custom: [___]           │
│                         │
│ [▓▓ Add to Cart ▓▓▓▓▓] │
│ [▓▓ Buy Now ▓▓▓▓▓▓▓▓▓] │
│                         │
│ Premium hog feed with   │
│ balanced nutrition...   │
│                         │
│ ── Often Ordered With ──│
│ ┌─────────────────────┐ │
│ │🧪 Feed Additive     │ │
│ │$18.99    [+ Add]    │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │💊 Vaccine A         │ │
│ │$45.00    [+ Add]    │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

### S3 — Cart Multi-Farm (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│ Shopping Cart (5 items across 2 farms)                              │
│                                                                      │
│ ┌──── Farm: Kessenich Red (#643) ────────────────────────────────┐  │
│ │ ┌────┐ Premium Feed         Qty: [48▾] │ Delete  │  $1,199.52 │  │
│ │ │ 🌾 │ Feed · $24.99/bag    ●In Stock   │         │            │  │
│ │ └────┘                                                         │  │
│ │ ┌────┐ Gate Latch Kit       Qty: [2▾]  │ Delete  │    $179.98 │  │
│ │ │ 🔧 │ Equipment · $89.99   ●Low Stock  │         │            │  │
│ │ └────┘                                                         │  │
│ │                              Subtotal (Farm 643): $1,379.50    │  │
│ └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│ ┌──── Farm: ESL (#952) ─────────────────────────────────────────┐   │
│ │ ┌────┐ Vaccine A            Qty: [10▾] │ Delete  │    $450.00 │   │
│ │ │ 💊 │ Health · $45.00/dose ●In Stock   │         │            │   │
│ │ └────┘                                                         │   │
│ │                              Subtotal (Farm 952):   $450.00    │   │
│ └────────────────────────────────────────────────────────────────┘   │
│                                                ┌────────────────┐    │
│                                                │ Total: $1,829  │    │
│                                                │ 5 items        │    │
│                                                │ 2 farms        │    │
│                                                │[▓▓ Checkout ▓▓]│    │
│                                                └────────────────┘    │
└──────────────────────────────────────────────────────────────────────┘
```

### S4 — Orders with Status Tracking (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│ Your Orders                                                          │
│                                                                      │
│ ┌─ Order #1042 ──────────────────────────────────────────────────┐  │
│ │ Placed: Mar 15  │  Farm: Kessenich Red  │  Total: $2,340.00   │  │
│ ├────────────────────────────────────────────────────────────────┤  │
│ │ Status:                                                        │  │
│ │  ●━━━━━━━●━━━━━━━●━━━━━━━○                                    │  │
│ │ Submitted Processing Shipped  Delivered                        │  │
│ │    ✓         ✓       ✓(now)                                    │  │
│ ├────────────────────────────────────────────────────────────────┤  │
│ │ 🌾 Premium Feed ×48     $24.99  [Buy Again]                   │  │
│ │ 🔧 Gate Latch ×2        $89.99  [Buy Again]                   │  │
│ │ 💊 Vaccine A ×10        $45.00  [Buy Again]                   │  │
│ ├────────────────────────────────────────────────────────────────┤  │
│ │                                         [▓▓ Order Again ▓▓▓]  │  │
│ └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│ ┌─ Order #1038 ──────────────────────────────────────────────────┐  │
│ │ Placed: Mar 8   │  Farm: ESL           │  Total: $899.52      │  │
│ │ ...                                                            │  │
│ └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### S5 — Favorites Page (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│ ♥ Your Favorites — Kessenich Red (#643)                             │
│                                                                      │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                  │
│ │ 🌾           │ │ 💊           │ │ 🔧           │                  │
│ │ Premium Feed │ │ Vaccine A    │ │ Gate Latch   │                  │
│ │ $24.99/bag   │ │ $45.00/dose  │ │ $89.99/unit  │                  │
│ │ ●In Stock    │ │ ●In Stock    │ │ ●Low Stock   │                  │
│ │ ♥ (filled)   │ │ ♥ (filled)   │ │ ♥ (filled)   │                  │
│ │ Qty:[1]      │ │ Qty:[1]      │ │ Qty:[1]      │                  │
│ │[▓▓Add to Cart]│ │[▓▓Add to Cart]│ │[▓▓Add to Cart]│                │
│ └──────────────┘ └──────────────┘ └──────────────┘                  │
│                                                                      │
│ ┌───────────────────────────────────────────────┐                    │
│ │  No more favorites. Browse the catalog to     │                    │
│ │  add items by clicking the ♡ icon.            │                    │
│ └───────────────────────────────────────────────┘                    │
└──────────────────────────────────────────────────────────────────────┘
```

### S7/S8/S9/S10 — Admin Panel (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│ Admin Panel                                                          │
│ ┌────────┬──────────┬─────────┬──────────────┐                       │
│ │ Farms  │ Supplies │ Orders  │Announcements │                       │
│ └────────┴──────────┴─────────┴──────────────┘                       │
│                                                                      │
│ ── Orders Tab Active ──                                              │
│ Filter: [All Farms ▾] [All Statuses ▾]  [▓▓ Export CSV ▓▓]         │
│                                                                      │
│ ┌──────┬──────────────┬────────┬──────────┬────────────┬──────────┐ │
│ │ # ID │ Farm         │ Date   │ Total    │ Status     │ Actions  │ │
│ ├──────┼──────────────┼────────┼──────────┼────────────┼──────────┤ │
│ │ 1042 │ Kessenich Red│ 3/15   │ $2,340   │[Shipped ▾] │ View     │ │
│ │ 1038 │ ESL          │ 3/8    │ $899     │[Delivered▾]│ View     │ │
│ │ 1035 │ Orange 2     │ 3/1    │ $156     │[Processing]│ View     │ │
│ └──────┴──────────────┴────────┴──────────┴────────────┴──────────┘ │
│                                                                      │
│ ── Supplies Tab (with Stock) ──                                      │
│ ┌──────┬───────────────┬──────┬────────┬───────┬────────┬─────────┐ │
│ │ ID   │ Name          │ Cat  │ Price  │ Stock │ Status │ Actions │ │
│ ├──────┼───────────────┼──────┼────────┼───────┼────────┼─────────┤ │
│ │ S001 │ Premium Feed  │ Feed │ $24.99 │ [245] │ ●In    │ Edit    │ │
│ │ S002 │ Gate Latch    │ Equip│ $89.99 │ [8]   │ ●Low   │ Edit    │ │
│ │ S003 │ Bedding Mat.  │ Maint│ $12.99 │ [0]   │ ●Out   │ Edit    │ │
│ └──────┴───────────────┴──────┴────────┴───────┴────────┴─────────┘ │
│                                                                      │
│ ── Announcements Tab ──                                              │
│ Type: [Info ▾]                                                       │
│ Message: [Welcome to FarmSupply v2!______________]                   │
│ [▓▓ Save Announcement ▓▓]  [Delete]                                 │
│ Preview: ┌──────────────────────────────────┐                        │
│          │ ℹ️ Welcome to FarmSupply v2!  [X] │                        │
│          └──────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────────────┘
```

### S12 — Tutorial Overlay

```
┌──────────────────────────────────────────────────────────────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░┌──────────────────┐░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░│  ✨ SPOTLIGHT    │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░│  (highlighted    │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░│   element)       │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░└──────────────────┘░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  ┌─────────────────────────────┐  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  🎓 Select Your Farm        │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  Step 1 of 8                │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ ┌─────────────────────────┐ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ │  📷 VISUAL SCREENSHOT   │ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ │  (inline HTML/CSS mini-  │ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ │   mockup of the UI area  │ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ │   300×180px, app colors) │ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │ └─────────────────────────┘ │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  Use the farm dropdown to   │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  choose which farm you're   │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  ordering for.              │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │                             │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  │  [← Prev]  [Next →] [Skip] │  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░  └─────────────────────────────┘  ░░░░░░░░░░░░░░░░░  │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
└──────────────────────────────────────────────────────────────────────┘
```

**Tutorial Steps (8 total, each with inline visual screenshot):**

| Step | Title | Screenshot Shows |
|------|-------|-----------------|
| 1 | Select Your Farm | Header + subnav with farm dropdown highlighted |
| 2 | Browse the Catalog | Category tabs + grid of 6 product cards |
| 3 | Add to Cart | Single product card with Add to Cart button highlighted |
| 4 | View Cart & Checkout | Cart items list with totals and Checkout button |
| 5 | Track Your Orders | Order cards with status progress bars |
| 6 | Favorites | Two cards side-by-side, one with heart icon highlighted |
| 7 | Dark Mode | Split before/after comparison of light vs dark theme |
| 8 | Admin Features | Admin panel with sidebar nav and order approval buttons |
| 9 | Schedule Deliveries | Catalog card with 📅 badge highlighted, Schedule Dialog open with frequency & discount preview |

Each screenshot is a 300×180px inline HTML/CSS mini-mockup using the app's actual color palette (`#1b3a4b`, `#264653`, `#2a9d8f`, `#e8734a`), with a subtle border and rounded corners.

**Tutorial Steps updated from 8 → 9 to cover scheduling feature.**

### S13 — Toast Notification

```
                                    ┌──────────────────────┐
                                    │ ✓ Premium Feed       │
                                    │   added to cart      │
                                    │              3s auto │
                                    └──────────────────────┘
```

### S14 — My Schedule Page (Desktop)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ 🐷 FarmSupply.seaboard │ Deliver to: Farm 643 │ [Search...] │ 🌙 │ ? │ Cart(3)│
├──────────────────────────────────────────────────────────────────────────┤
│ ☰ All Supplies │ Bulk Order │ Your Orders │ Favorites ♥ │ 📅 My Schedule │ Admin │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│ 📅 My Scheduled Deliveries — Kessenich Red (#643)                       │
│                                                                          │
│ ┌────────────────────────────────────────────────────────────────────┐   │
│ │ 💰 Savings Banner                                                  │   │
│ │ You save $47.85/month with scheduled deliveries (3 active items)  │   │
│ └────────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│ ┌──────┬───────────────┬───────────┬────────────────┬────────┬────────┐ │
│ │ Item │ Frequency     │ Qty       │ Price          │ Next   │Actions │ │
│ ├──────┼───────────────┼───────────┼────────────────┼────────┼────────┤ │
│ │ 🌾   │ Every 2 weeks │ 48 bags   │ ~~$24.99~~     │ Apr 22 │ Edit   │ │
│ │ Feed │               │           │ $22.49 (−10%) │        │ Pause  │ │
│ │      │               │           │ Save $5.99/mo │        │ Cancel │ │
│ ├──────┼───────────────┼───────────┼────────────────┼────────┼────────┤ │
│ │ 💊   │ Monthly       │ 10 doses  │ ~~$45.00~~     │ May 1  │ Edit   │ │
│ │ Vax  │               │           │ $40.50 (−10%) │        │ Pause  │ │
│ │      │               │           │ Save $4.50/mo │        │ Cancel │ │
│ ├──────┼───────────────┼───────────┼────────────────┼────────┼────────┤ │
│ │ 🔧   │ Every 3 months│ 2 units   │ ~~$89.99~~     │ Jun 15 │ Edit   │ │
│ │Latch │               │           │ $85.49 (−5%)  │        │ Pause  │ │
│ │      │               │           │ Save $1.50/qtr│        │ Cancel │ │
│ └──────┴───────────────┴───────────┴────────────────┴────────┴────────┘ │
│                                                                          │
│ ┌────────────────────────────────────────────────────────────────────┐   │
│ │ No more schedules. Browse the catalog and click 📅 to schedule.  │   │
│ └────────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

### S14 — My Schedule Page (Mobile 375px)

```
┌─────────────────────────┐
│ 🐷 FarmSupply │☰│🌙│?│🛒│
├─────────────────────────┤
│ 📅 My Schedule          │
│ Farm: [Kessenich Red ▾] │
├─────────────────────────┤
│ 💰 You save $47.85/mo   │
│    3 active schedules   │
├─────────────────────────┤
│ ┌─────────────────────┐ │
│ │ 🌾  Premium Feed    │ │
│ │ Every 2 weeks · 48  │ │
│ │ ~~$24.99~~ → $22.49 │ │
│ │ 📅 Next: Apr 22     │ │
│ │ [Edit][Pause][Cancel]│ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ 💊  Vaccine A       │ │
│ │ Monthly · 10 doses  │ │
│ │ ~~$45.00~~ → $40.50 │ │
│ │ 📅 Next: May 1      │ │
│ │ [Edit][Pause][Cancel]│ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

### S15 — Schedule Dialog Modal (Desktop)

```
┌──────────────────────────────────────────────────┐
│ 📅 Schedule Recurring Delivery          [X] Close│
│                                                   │
│  ┌────────────┐  Premium Feed                    │
│  │    🌾      │  Category: Feed                  │
│  │   (icon)   │  $24.99 / bag                    │
│  └────────────┘  ●In Stock (245 available)        │
│                                                   │
│  ── Delivery Frequency ──                        │
│  ○ Weekly        ○ Every 2 Weeks                 │
│  ● Monthly       ○ Every 3 Months                │
│                                                   │
│  Quantity per delivery:                           │
│  [1 bag] [1 pallet (48)] [1 truck (960)]         │
│  Custom: [48__]                                   │
│                                                   │
│  First delivery date:                             │
│  [📅 Apr 22, 2026    ]                           │
│                                                   │
│  ── Price Comparison ──────────────────────────  │
│  │  Regular price:   $24.99/bag                  │
│  │  Scheduled price: $22.49/bag  💰 Save 10%     │
│  │  Per delivery:    48 × $22.49 = $1,079.52     │
│  │  Monthly savings: $5.99                       │
│  └───────────────────────────────────────────────│
│                                                   │
│  [▓▓▓▓▓ Confirm Schedule ▓▓▓▓▓]                 │
│  [         Cancel         ]                       │
└──────────────────────────────────────────────────┘
```

### S15 — Schedule Dialog Modal (Mobile — Full Screen)

```
┌─────────────────────────┐
│ [← Back]   Schedule     │
├─────────────────────────┤
│         🌾              │
│    Premium Feed         │
│    Feed · $24.99/bag    │
│                         │
│ ── Frequency ──         │
│ ○ Weekly                │
│ ○ Every 2 Weeks         │
│ ● Monthly               │
│ ○ Every 3 Months        │
│                         │
│ Qty: [1][48][960]       │
│ Custom: [48__]          │
│                         │
│ First delivery:         │
│ [📅 Apr 22, 2026    ]  │
│                         │
│ ┌─────────────────────┐ │
│ │ Regular:  $24.99    │ │
│ │ Schedule: $22.49    │ │
│ │ 💰 Save 10%         │ │
│ │ $5.99/mo savings    │ │
│ └─────────────────────┘ │
│                         │
│ [▓▓ Confirm Schedule ▓] │
│ [      Cancel      ]    │
└─────────────────────────┘
```

---

## 4. Component Library

| # | Component | Used In | Description |
|---|-----------|---------|-------------|
| C1 | `AppHeader` | All screens | Logo, search bar, dark mode toggle, help icon, cart badge, account |
| C2 | `SubNav` | All screens | Navigation links + farm selector dropdown |
| C3 | `AnnouncementBanner` | Top of all pages | Colored bar (info/warning/alert), dismissible |
| C4 | `FarmDashboard` | Catalog page | Recent orders, quick reorder, low-stock alerts |
| C5 | `SupplyCard` | Catalog, Favorites | Product card with icon, price, stock badge, favorite heart, qty presets, add-to-cart |
| C6 | `StockBadge` | Cards, Modal, Admin | Color-coded: green "In Stock", yellow "Low Stock", red "Out of Stock" |
| C7 | `QuantityPresets` | Cards, Modal | Category-based quick buttons (1/48/960 for Feed, 1/5/10 for Equipment) |
| C8 | `FavoriteToggle` | Cards, Modal | Heart icon, toggles filled/outline state |
| C9 | `ProductDetailModal` | Overlay on Catalog | Full product info + frequently ordered together |
| C10 | `FrequentlyOrderedTogether` | Product Detail Modal | Horizontal row of 2-3 related item mini-cards |
| C11 | `CartFarmGroup` | Cart page | Farm-grouped item section with subtotal |
| C12 | `CartItem` | Cart page | Item row with icon, qty selector, delete, price |
| C13 | `OrderCard` | Orders page | Order header + status bar + line items + actions |
| C14 | `StatusProgressBar` | Order cards | 4-step visual: Submitted → Processing → Shipped → Delivered |
| C15 | `BuyAgainButton` | Order line items | Adds item to cart with toast |
| C16 | `OrderAgainButton` | Order cards | Re-adds all items from order |
| C17 | `ToastNotification` | Global overlay | Slide-in/out from bottom-right, auto-dismiss 3s |
| C18 | `TutorialOverlay` | Global overlay | Dim backdrop + spotlight cutout + tooltip + navigation |
| C19 | `DarkModeToggle` | Header | Moon/sun icon button |
| C20 | `AdminTabs` | Admin page | Tab bar: Farms, Supplies, Orders, Announcements |
| C21 | `AdminOrdersTable` | Admin Orders tab | Sortable/filterable table with status dropdowns |
| C22 | `CSVExportButton` | Admin Orders tab | Downloads all orders as CSV |
| C23 | `HamburgerMenu` | Mobile header | Slide-in navigation drawer |
| C24 | `EmptyState` | Favorites, Cart, Orders | Illustrated empty state with CTA |
| C25 | `ScheduleBadge` | Catalog cards, Product Detail Modal | Small 📅 badge/icon button on supply cards to open Schedule Dialog |
| C26 | `ScheduleDialog` | Overlay on Catalog/Schedule page | Modal with frequency selector, qty presets, date picker. No discount — schedule is a convenience tool |
| C27 | `ScheduleTable` | My Schedule page | Table of active scheduled items with regular pricing (bulk discount shown for qty ≥ 10), next-delivery date, and Edit/Cancel actions |
| C28 | `BulkDiscountDisplay` | Catalog cards, Cart, Product Modal, Schedule page | Strikethrough original price + green discounted price + "Bulk Save 5%" tag. Shown when qty ≥ 10 |
| C29 | `ReserveButton` | Catalog cards (out-of-stock), Product Detail Modal (out-of-stock) | Orange outline button (🔒 Reserve) replacing Add to Cart for stock=0 items |
| C30 | `ReserveConfirmDialog` | Overlay on Catalog | Modal with product name, quantity input, "Confirm Reservation" button. Shows toast on confirm |
| C31 | `ReservedBadge` | Catalog cards | Orange outline badge showing "🔒 Reserved" on cards for items that have been reserved |
| C32 | `ReservationsSection` | My Schedule page (bottom) | Table of reserved items with Item, Qty, Date Reserved, Status ("Pending Restock") |

**Total: 32 reusable components**

---

## 5. Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| **Card click** | Opens Product Detail Modal (S2) with slide-up animation |
| **Modal close** | Click X, click backdrop, or press Escape |
| **Add to Cart** | Toast "✓ {Item} added to cart", cart badge count increments |
| **Favorite toggle** | Heart fills/unfills, toast "♥ Added to favorites" / "Removed from favorites" |
| **Quantity presets** | Click preset → fills qty input; user can still type custom number |
| **Buy Again** | Adds item qty 1 to current farm's cart, toast confirmation |
| **Order Again** | Adds all items from order to cart, toast "✓ {n} items added to cart" |
| **Farm switch** | Cart for current farm is preserved; new farm's cart loads (may be empty) |
| **Checkout** | Creates one order per farm group, clears cart, toast "✓ Order submitted" |
| **Dark mode toggle** | Smooth CSS transition (0.3s) on all colors; saves to localStorage |
| **Status update (admin)** | Dropdown changes order status in place, toast confirmation |
| **CSV export** | Triggers file download of orders.csv |
| **Announcement dismiss** | Slide-up animation, dismissed flag saved to sessionStorage |
| **Tutorial navigation** | Next/Prev buttons move spotlight; Skip ends tutorial |
| **Out of stock** | Add-to-Cart button disabled, shows "Out of Stock" text |
| **Hamburger menu (mobile)** | Slide-in drawer from left with all nav links |
| **Search/filter** | Instant filter on keypress; sidebar filters (category, sort) are deferred — user selects options then clicks "Apply Filters" button |
| **Modal on mobile** | Full-screen takeover instead of centered overlay |
| **Schedule button (card)** | Click 📅 on any supply card → opens Schedule Dialog (S15) pre-filled with that item |
| **Schedule confirm** | Validates frequency + qty + date, creates schedule, toast "✓ {Item} scheduled successfully", redirects to My Schedule |
| **Schedule edit** | Opens Schedule Dialog pre-filled with current schedule values; save updates schedule in place |
| **Schedule pause** | Toggles schedule to paused state; row greys out, "Resume" replaces "Pause" button |
| **Schedule cancel** | Confirmation prompt → removes schedule; toast "Schedule cancelled" |
| **Bulk quantity discount** | When qty input ≥ 10, show strikethrough original price + green discounted price + "Bulk Save 5%" tag. Applies on catalog cards (dynamic), cart lines, product modal, and schedule page. Discount removed if qty drops below 10 |
| **Reserve (out-of-stock)** | Out-of-stock items hide Add to Cart / Schedule buttons. Show "🔒 Reserve" button (orange outline). Click opens Reserve Confirmation Dialog (S16) |
| **Reserve confirm** | Enter quantity → click "Confirm Reservation" → toast "✓ Reserved — we'll notify when back in stock". Card shows "🔒 Reserved" badge. Item appears in Reservations section on My Schedule page |
| **Savings banner** | Removed — schedule is a convenience tool, not a discount tool |

---

## 6. Accessibility Considerations

| Area | Requirement |
|------|-------------|
| **Keyboard Navigation** | All interactive elements reachable via Tab; modals trap focus; Escape closes modals/drawers |
| **Focus Management** | Opening a modal moves focus to modal title; closing returns focus to trigger element |
| **Screen Reader** | ARIA labels on icon buttons (cart, dark mode, help, favorite); ARIA live region for toast notifications; role="dialog" on modals |
| **Color Contrast** | All text meets WCAG AA 4.5:1 ratio in both light and dark modes; stock badges use text labels not just color |
| **Touch Targets** | Minimum 44×44px on mobile for all buttons and interactive elements |
| **Responsive** | Functional from 320px to 1920px; no horizontal scroll at any breakpoint |
| **Dark Mode** | Verified contrast ratios in dark palette; focus rings visible in both modes |
| **Status Bar** | Progress steps labeled as text (not just dots) for screen reader comprehension |
| **Forms** | All inputs have associated labels; required fields marked; error messages linked via aria-describedby |
| **Landmark Regions** | header, nav, main, complementary (sidebar) landmarks defined for screen reader navigation |

---

## 7. Open Design Questions

| # | Question | Options | Impact |
|---|----------|---------|--------|
| Q1 | Should the farm dashboard (S1 banner) be collapsible? | A) Always visible B) Collapsible with toggle | Screen real estate vs quick access |
| Q2 | Toast notification position on mobile | A) Bottom-center full-width B) Top-center | Avoid obstruction of bottom nav actions |
| Q3 | Multi-farm cart checkout — one button or per-farm buttons? | A) Single "Checkout All Farms" B) "Checkout" per farm group | UX simplicity vs granular control |
| Q4 | Favorites — global list or per-farm? | SPEC says per-farm (localStorage per farm) — confirm this is desired vs a global list | Data model + UX |
| Q5 | Tutorial — auto-play on first visit or require opt-in? | A) Auto-play first visit B) Only via ? icon | Onboarding friction vs discoverability |
| Q6 | Product detail modal — should it support deep-linking (URL hash)? | A) Yes, shareable URLs B) No, modal only | Bookmarkability vs complexity |
| Q7 | Low-stock threshold — fixed at ≤10 or configurable by admin? | A) Fixed ≤10 B) Admin-configurable threshold | Admin flexibility vs simplicity |

---

*Prototype created by 🎨 Designer — 15 screens, 28 components, 7 open design questions.*
