# FarmStock — Demo Script

**Duration:** ~5 minutes  
**Audience:** Business stakeholders & team  
**Presenter:** Business Analyst perspective  
**Setup:** Open the app fresh in Chrome. User dropdown should show "Admin." Have a Grow-to-Finish farm selected.

---

## Opening (15 seconds)

> "Good morning. Today I'm walking you through **FarmStock** — an internal supply ordering platform for our farm operations. Farm managers browse a catalog of 30 supplies, place orders scoped to their farm, and track deliveries — while admins manage inventory, access control, and fulfillment. Let's jump in."

---

## Act 1 — User Switching & Farm Access Control (30 seconds)

**Action:** Point to the **user dropdown** (shows "Admin").

> "We start with the **user selector**. As Admin I see all 400+ farms and the admin panel. Watch what happens when I switch."

**Action:** Select **"Dustin Miller"**.

> "The greeting changes to 'Hello, Dustin' and — this is key — his **farm dropdown** now only shows his three assigned farms: 643, 786, and 917. He can't see or order for any farm he's not assigned to. That mapping is managed by admins in the Users tab."

**Action:** Select **Farm 643 – Kessenich Red**.

> "Everything — catalog, cart, orders, favorites — is now scoped to Farm 643. The **Current Farm** badge updates in the header."

**Action:** Toggle **dark mode** (moon icon), then toggle back.

> "Quick note: **dark mode** is a one-click toggle that persists across sessions. And the **?** icon launches a 14-step guided tutorial for new users."

---

## Act 2 — Supply Eligibility (40 seconds)

**Action:** Scroll the catalog — point to the **grayed-out cards** with red **"⛔ Not Eligible"** badges at the bottom.

> "Here's a critical business requirement: **supply eligibility**. Not every farm can order every item. The system evaluates 31 rules based on three factors — **farm type**, **installed equipment**, and **certifications**. Farm 643 is a Grow-to-Finish operation, so items like 'Sow Gestation Feed' and 'Farrowing Crate Pads' are grayed out and pushed to the bottom — those are Farrowing-only supplies."

**Action:** Click a **grayed-out card** to open its detail modal.

> "Users can still click to see product details, but instead of an Add to Cart button there's a red **restriction box** explaining exactly why it's blocked — for example, 'Sow Gestation Feed is formulated for farrowing farms with breeding sows only.' That language comes directly from admin-configured rules."

**Action:** Point to the **sidebar Stock Summary** — the **"Not Eligible"** row with red dot and count.

> "The sidebar also has a **Not Eligible filter** so users can quickly see which items they can't order, alongside the standard In Stock, Low Stock, and Out of Stock filters."

**Action:** Switch farm to **#11 – SBF 011** (Farrowing).

> "When I switch to a Farrowing farm, the catalog flips instantly — 'Sow Gestation Feed' is now orderable, but 'Finishing Feed' and 'Sorting Panels' are grayed out. The results bar confirms the count."

---

## Act 3 — Smart Search & Catalog Filters (30 seconds)

**Action:** Click the **search bar** and type **"vac"**.

> "The search bar features **Amazon-style autocomplete** with scored fuzzy matching. Results rank by relevance — exact hits first, then starts-with, contains, and fuzzy character matching. Notice the **ghost text** prediction behind my cursor."

**Action:** Press **Tab** to accept the ghost suggestion, then **Enter**.

> "Tab accepts the prediction. The grid filters instantly and the results bar shows the match count."

**Action:** Click the **× clear button**, then click **"Low Stock"** in the sidebar, then click a **category chip**.

> "We also have the **Stock Summary filter** with five levels — In Stock, Low Stock, Out of Stock, and Not Eligible — plus **category chips** for Feed, Health, Equipment, Maintenance, Feed Additive, and Supplies. All filters stack together."

---

## Act 4 — Product Cards, Detail Modal & Dashboard (35 seconds)

**Action:** Reset filters. Point to product card features.

> "Each card shows the **stock badge**, a **heart icon** for Favorites, and badges for Reserved or Scheduled items. Below the price are **category-specific quantity presets** — Feed gets '1 Bag, 1 Pallet, 1 Truck,' Equipment gets '1, 5, 10,' and so on."

**Action:** Click a card to open the **detail modal**.

> "The detail modal shows the full description, stock count, quantity presets, and a **Frequently Ordered Together** section at the bottom with one-click add for related items."

**Action:** Click **"1 Pallet (48)"** then **"Add to Cart."** Close the modal.

> "Cart badge updates immediately."

**Action:** Point to the **Farm Dashboard** at the top of the catalog.

> "Above the grid, the **Farm Dashboard** shows three panels: **Recent Orders**, **Quick Reorder** for the farm's most-ordered items, and **Low Stock Alerts** for supplies they frequently order that are running low."

---

## Act 5 — Favorites (10 seconds)

**Action:** Heart a couple items, then click the **♥ Favorites** tab.

> "Favorited items are scoped per farm. The **Favorites page** gives quick access with add-to-cart and quantity inputs — great for repeat orders."

---

## Act 6 — Cart, Notes & Volume Discounts (35 seconds)

**Action:** Navigate to the **Cart** page.

> "The cart is **multi-farm aware**. If a user manages multiple farms and adds items for each, they're grouped separately — checkout creates one order per farm."

**Action:** Point to the **discount badge** on the 48-unit item.

> "Volume discounts apply automatically across **seven tiers**. Our 48-unit pallet triggers **4% off**. The tiers go up to **10% for a full truckload of 960+ units**. Original price is struck through with the discounted price in green."

**Action:** Type a note in the **notes field**: "Deliver to Barn 2, south entrance."

> "Each line item has a **notes field** for delivery instructions. These carry through to the order and are visible to fulfillment."

**Action:** Point to the **Order Summary sidebar**.

> "The sidebar breaks down per-farm totals and the grand total, with a clear note that checkout creates separate orders."

---

## Act 7 — Checkout & Order Tracking (25 seconds)

**Action:** Click **"Checkout All Farms"**.

> "Checkout creates the orders, clears the cart, and redirects to **Your Orders**."

**Action:** Point to an order card.

> "Each order card shows the date, total, order number, and a **four-step status tracker** — Submitted, Processing, Shipped, Delivered — with checkmarks for completed stages. Every item has a **Buy Again** button, the footer has **Order Again** to reorder the entire order, and our delivery notes appear in italics."

---

## Act 8 — Returns (20 seconds)

**Action:** Point to a **Delivered** order's **"↩ Return Items"** button (or describe).

> "Once an order reaches Delivered, a **Return Items** button appears. It opens a dialog to select items, return quantity, a reason from six options — Damaged, Wrong Item, Not Needed, Quality, Overstock, or Other — plus optional notes. After submission, the order shows a **Return Requested** badge that admins process through Approved, Refunded, or Denied."

---

## Act 9 — Reservations & Schedules (25 seconds)

**Action:** Click **Reservations** in the subnav.

> "The **Reservations** page tracks out-of-stock holds. Each card shows the item, quantity, date reserved, and estimated restock date. When stock is replenished, the status flips to 'Back in Stock' with a one-click **Add to Cart** button."

**Action:** Click **My Schedule**.

> "The **Schedules** page manages recurring orders — **Weekly, Bi-Weekly, or Monthly** — with controls to edit quantity and frequency, pause and resume, or cancel. Volume discounts apply to scheduled quantities automatically."

---

## Act 10 — Admin Panel (50 seconds)

**Action:** Switch to **Admin** in the user dropdown. Click **Admin Panel**.

> "The Admin Panel has five tabs."

### Farms Tab
> "**Farms** shows all 400+ farms in a sortable table with full CRUD — add farms with type, region, equipment, certifications, and manager info."

**Action:** Click **Supplies**.

### Supplies Tab
> "**Supplies** lists all 30 items with **inline stock editing**. When stock goes from zero to positive, pending reservations automatically flip to 'Back in Stock.'"

**Action:** Click **Eligibility Rules**.

### Eligibility Rules Tab
> "**Eligibility Rules** is where access control meets inventory. The table shows all 31 rules — which supply, what rule type (Farm Type, Equipment, or Certification), the condition, and a plain-English explanation. Admins can add, edit or delete rules and they take effect immediately."

**Action:** Click **Orders**.

### Orders Tab
> "**Orders** is the fulfillment dashboard — filter by farm or status, update order status via dropdown, process return requests in the Return column, and **Export CSV** for reporting."

**Action:** Click **Users**.

### Users Tab
> "**Users** manages access control. Each card shows the user, their assigned farms as removable chips, and a dropdown to assign new farms. This is what determines which farms a user sees when they log in."

---

## Closing (10 seconds)

> "FarmStock delivers a complete supply chain workflow — smart search, eligibility enforcement, volume discounts, multi-farm ordering, returns, reservations, recurring schedules, and full admin control — all running as a single-page app in any browser with zero installation. Happy to take questions."

---

## Quick Reference — All Features (32)

| # | Feature | Location | How to Demo |
|---|---------|----------|-------------|
| 1 | User switching | Header dropdown | Select different users |
| 2 | Farm-scoped access | Farm dropdown | Switch users, observe farm list changes |
| 3 | Supply eligibility | Catalog grid + modal | Switch farm types, see grayed-out items |
| 4 | Not Eligible sidebar filter | Sidebar Stock Summary | Click "Not Eligible" row |
| 5 | Eligibility rules admin | Admin → Eligibility Rules | View/add/delete rules |
| 6 | Smart search + autocomplete | Search bar | Type partial text, see ranked suggestions |
| 7 | Ghost autofill | Search bar | Type and Tab to accept gray prediction |
| 8 | Search clear button | × in search bar | Click after searching |
| 9 | Category filter dropdown | Next to search bar | Change category |
| 10 | Stock summary sidebar | Catalog left panel | Click In/Low/Out/Not Eligible rows |
| 11 | Category chips | Catalog sidebar | Click chip pills |
| 12 | Farm dashboard | Top of catalog | Show recent orders, quick reorder, alerts |
| 13 | Product detail modal | Click any card | View full details + restrictions |
| 14 | Quantity presets | Cards + modal | Show bag/pallet/truck |
| 15 | Frequently Ordered Together | Detail modal bottom | View cross-sell suggestions |
| 16 | Volume discounts (7 tiers) | Cart line items | Add 48+ units, see discount badge |
| 17 | Favorites | Heart icon + ♥ tab | Toggle hearts, visit Favorites page |
| 18 | Reservations | Out-of-stock → Reserve | Reserve, check Reservations tab |
| 19 | Recurring schedules | 🔁 button → Schedule tab | Create schedule, view/edit/pause |
| 20 | Multi-farm cart | Cart page | Add items for multiple farms |
| 21 | Order notes | Cart text field | Type instructions per item |
| 22 | Checkout | Cart → Checkout All Farms | Place order |
| 23 | Order status tracker | Your Orders | View 4-step progress bar |
| 24 | Buy Again / Order Again | Your Orders | Click buttons |
| 25 | Returns flow | Delivered → Return Items | Open dialog, select items + reason |
| 26 | Admin: Farms | Admin → Farms tab | View/add/delete farms |
| 27 | Admin: Supplies & stock | Admin → Supplies tab | Edit stock inline |
| 28 | Admin: Orders + CSV export | Admin → Orders tab | Filter, update status, export |
| 29 | Admin: Return processing | Admin → Orders → Return column | Update return status |
| 30 | Admin: User management | Admin → Users tab | Assign/revoke farm access |
| 31 | Dark mode | Moon/sun icon | Toggle, persists across sessions |
| 32 | Guided tutorial | ? icon | 14-step interactive walkthrough |
