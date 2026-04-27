# In-Transit Inventory Visibility — Requirements

**Project:** In-Transit Inventory Visibility  
**Status:** Discovery Spike — Week 3  
**Created:** April 13, 2026  
**Purpose:** High-level requirements translated from the problem statement. Focused on "what is needed" — not "how it's built."

---

## Problem Statement

The Supply Chain, Plant Operations, and Sales teams lack a reliable, centralized view of inventory that has shipped but not yet been received across plants, 3PLs, and co-packers. Today, once a transfer order departs the originating location and before it is physically scanned in at the destination, inventory is effectively invisible, inconsistently represented, or prematurely treated as "on hand" depending on the scenario (EDI vs non-EDI, plant vs 3PL).

This gap forces teams to rely on manual calls, emails, spreadsheets, and tribal knowledge to answer basic questions such as:

- What inventory is on the way?
- When will it arrive?
- Can it be allocated to customer orders?
- Is it sitting in transit, on the yard, or already unloaded?

As a result, teams experience:

- Incorrect order allocation and avoidable shortages
- Overproduction of items that are already in transit
- Poor inbound planning (dock space, labor, freezer capacity)
- Reconciliation issues during stock close
- Increased operational risk during nights/weekends

Without clear in-transit visibility, inventory decisions are made with partial information, leading to cost, service, and trust impacts across the business.

---

## Primary User

**Inventory Planner** — The person making allocation, production, and inbound planning decisions. This application is optimized for their visibility needs.

---

## Impacted Systems

| System | Role | Transaction Flow |
|---|---|---|
| **Custom ERP (OMS)** | Central hub — consolidates all inventory transactions, provides the unified view | All sources feed into it; visibility screens live here |
| **Carlisle** | Plant floor system | Sends all plant-level transactions (ship confirmations, receipts, production) into the ERP |
| **3PL (EDI)** | 3PLs with electronic integration | Send movement transactions automatically via EDI (945 Shipping Advice, 944 Stock Receipt) |
| **3PL (Manual)** | 3PLs without EDI | Send movements via email/phone/docs; billing clerks at plants manually enter into the ERP |

---

## Scenarios In-Scope

| Scenario | Current Failure Mode |
|---|---|
| **Plant → Plant** | Inventory vanishes — gone from origin, not at destination, no in-transit state |
| **Plant → 3PL** | Phantom inventory — ERP shows on-hand at 3PL immediately after billing, before truck arrives |
| **3PL → Plant** | Inventory is unknowable — ERP may not know shipment occurred (especially non-EDI) |
| **3PL → 3PL** | Inventory is unknowable — same as above |

---

## Functional Requirements

### FR-1. In-Transit Inventory State

The ERP must support a distinct inventory status — **In-Transit** — that exists between ship confirmation and receipt confirmation. Inventory in this state is:

- Not counted as on-hand at the origin
- Not counted as on-hand at the destination
- Visible as a separate category attributed to a specific destination
- Queryable by planners without opening another system

### FR-2. In-Transit Dashboard (Primary Planner View)

Inventory planners must be able to see all in-transit inventory in a single consolidated view, showing:

| Data Point | Purpose |
|---|---|
| Transfer order # | Identify the shipment |
| Origin (plant or 3PL) | Where it came from |
| Destination (plant or 3PL) | Where it's going |
| Item(s) / SKU(s) | What's on the truck |
| Quantity / weight | How much |
| Ship date/time | When it left |
| Expected arrival date/time | When it should get there |
| Current status | Shipped / In-Transit / Expected Today / On Yard / Receiving / Received |
| Source type | Carlisle, EDI, or Manual — so planners know the confidence level of the data |
| Age in transit | How long it's been moving (flag if exceeding expected window) |

### FR-3. Entry into In-Transit

A shipment enters in-transit status when:

| Origin Type | Trigger Event | Data Required |
|---|---|---|
| **Plant (Carlisle)** | Carlisle billing/ship confirmation | Transfer order #, ship date/time, origin location, destination location, item(s), quantity, weight, load ID, BOL # |
| **3PL (EDI)** | EDI 945 (Shipping Advice) received | Same fields, sourced from 945 segments: order #, ship date, carrier, items, quantities |
| **3PL (Non-EDI)** | Manual entry in ERP | Same fields, entered by billing clerks at the plants. Must capture who entered and when. |

### FR-4. Exit from In-Transit

A shipment exits in-transit status when:

| Destination Type | Trigger Event | Data Required |
|---|---|---|
| **Plant (Carlisle)** | Carlisle receiving scan | Receipt date/time, quantities received, any variances (short/over/damage) |
| **3PL (EDI)** | EDI 944 (Warehouse Stock Receipt) received | Receipt date/time, quantities confirmed |
| **3PL (Non-EDI)** | Manual receipt confirmation in ERP | Receipt date/time, quantities, entered by whom |

### FR-5. Prevent Phantom Inventory (Plant → 3PL)

When a plant ships to a 3PL, inventory must move to **In-Transit** — not directly to "on-hand at 3PL." The current behavior where billing immediately places inventory at the destination must be changed. On-hand at destination should only be set upon receipt confirmation (944 or manual).

### FR-6. Aging and Exception Alerts

The system should flag in-transit inventory that has exceeded the expected transit window. Critical scenarios:

- Loads that have been in-transit over a configurable threshold
- Loads with no receipt confirmation within the expected window
- Perishable product approaching shelf-life limits in transit

### FR-7. Filtering and Search

Planners must be able to filter the in-transit view by:

- Destination location
- Origin location
- Item / SKU
- Date range (shipped, expected arrival)
- Status
- Source type (Carlisle / EDI / Manual)
- Free-text search (transfer #, BOL, item)

### FR-8. Transit Time Estimation (Lane Table)

A reference table of expected transit times by origin→destination pair must be built and maintained. This table is used to:

- Calculate expected arrival dates
- Determine "Expected Today" status
- Flag overdue transfers

### FR-9. Partial Receipt Support

When a load arrives and is partially received (some items scanned, others pending), the transfer should split into received and remaining portions. The dashboard should reflect what has been received and what is still outstanding at the line item level.

### FR-10. Transfer Detail View

Clicking a transfer on the dashboard must show:

- Full status timeline (order created → shipped → in-transit → on yard → receiving → received)
- All transfer header details (BOL, carrier, load ID, dates, source type)
- Line item detail (item, description, cases, weight, received quantity)

---

## Data Requirements by Source

### From Carlisle (All Plant Transactions)

**Ship event:**
- Transfer order #
- Ship date/time
- Origin plant
- Destination (plant or 3PL)
- Items (SKU-level)
- Quantities (cases)
- Weights
- Load ID
- BOL #
- Carrier (if available)

**Receive event:**
- Transfer order #
- Receipt date/time
- Items
- Quantities received
- Variance flag (short/over/damage)

### From EDI 3PLs

**EDI 945 (Shipping Advice):**
- Order / transfer order #
- Ship date
- Origin warehouse
- Destination
- Items (SKU-level)
- Quantities
- Carrier / PRO #

**EDI 944 (Stock Receipt):**
- Order / transfer order #
- Receipt date
- Items
- Quantities received
- Variance detail

### From Non-EDI 3PLs (Manual Entry)

Same data fields as above, but the ERP must provide a manual entry screen that captures:

- Transfer order # (or reference)
- Ship date/time
- Origin 3PL
- Destination
- Items, quantities
- BOL # (if available)
- Who entered it and when (audit trail)

---

## Non-Functional Considerations

| Consideration | Requirement |
|---|---|
| **Timeliness** | Carlisle and EDI events should be reflected in the in-transit view within minutes, not hours. Manual entries are inherently delayed but should be entered same-day. |
| **Accuracy** | Quantities shown must match what was actually shipped. Variance handling (short shipments, overages) must be supported at receipt. |
| **Trust** | Planners need to know the confidence level of what they're seeing. A Carlisle-sourced record is high-confidence. A manual 3PL entry with no receipt confirmation is lower. Source type should be visible on every record. |
| **Availability** | Nights and weekends are when risk is highest. The view must be available 24/7 without reliance on a person to update it. |
| **Performance** | Dashboard should load in seconds, not minutes. Planners will check this frequently throughout the day. |

---

## Known Constraints

- The ERP (OMS/AS400) is the system of record — any solution must work within or alongside it
- EDI capability varies by 3PL — some will never support EDI
- Manual entry will always be part of the picture for some 3PLs
- Carlisle is under Seaboard's control; 3PL systems are not
- Manual entry is owned by billing clerks at the plants

---

## Decisions Made

| Decision | Rationale |
|---|---|
| **Visibility only — no allocation against in-transit** | Start simple. Allocation can be layered on later. |
| **Build a lane reference table** | Required for expected arrival dates and overdue flagging. |
| **Support partial receipts** | Split into received vs. remaining at the line item level. |
| **In-transit view only — no historical reporting** | History exists elsewhere. Keep scope tight. |
| **Single destination per load** | Multi-stop loads are not assumed for this phase. |
| **Carrier GPS / tracking is out of scope** | Flagged as a future enhancement. |
| **Manual entry owned by billing clerks at plants** | Not planners, not 3PLs. |

---

## Deferred / Out of Scope

- Allocation of customer orders against in-transit inventory
- Carrier GPS / live tracking integration
- Manual entry workflow screens for billing clerks (separate design needed)
- Historical / completed transfer reporting
- Lane reference table management UI
- Analytics or trend visualization
- Multi-stop load support
- Cost/effort estimation
