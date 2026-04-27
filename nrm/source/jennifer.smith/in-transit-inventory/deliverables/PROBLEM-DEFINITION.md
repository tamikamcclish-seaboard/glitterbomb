# In-Transit Inventory Visibility — Problem Definition

**Project:** In-Transit Inventory Visibility  
**Status:** Discovery Spike — Week 3  
**Created:** April 13, 2026  
**Purpose:** Define the in-transit inventory problem clearly, identify users and decisions impacted, and document current-state pain points.

---

## Problem Statement

The Supply Chain, Plant Operations, and Sales teams lack a reliable, centralized view of inventory that has shipped but not yet been received across plants, 3PLs, and co-packers.

Today, once a transfer order departs the originating location and before it is physically scanned in at the destination, inventory is effectively invisible, inconsistently represented, or prematurely treated as "on hand" depending on the scenario (EDI vs non-EDI, plant vs 3PL).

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

**Inventory Planner** — The person making allocation, production, and inbound planning decisions. The application is focused on their visibility needs.

---

## The Three Visibility Failures

The problem manifests differently depending on the transfer scenario. These are not three versions of the same issue — they are three distinct failure modes.

### 1. Plant → Plant: Inventory Vanishes

**What happens today:**

- Carlisle (at the origin plant) picks, scans, and ships the transfer order
- Billing (via Carlisle) closes the order
- Inventory is decremented from the origin plant in the ERP
- No true "in-transit" bucket exists in OMS

**The gap:**

- ERP knows the order shipped and inventory left the origin
- ERP does NOT tie that inventory to the destination in a visible way
- Inventory is no longer on-hand at the origin and not yet on-hand at the destination
- Users rely on Load ID, BOL, emails, calls, and tribal knowledge of transit time
- No reliable ERP view says "this inventory exists, it belongs to the destination, and it is on the way"

**When it resolves:**

- Receiving scans pallets into Carlisle at the destination plant
- Carlisle sends transactions back to OMS
- Inventory increases at the destination and the order closes fully

**EDI is not a factor** — Plant-to-Plant behaves like a non-EDI flow regardless.

**Key reality:** Plant-to-Plant transfers have a forced blind spot between ship and receipt.

---

### 2. Plant → 3PL: Phantom Inventory Appears

**What happens today:**

- Carlisle ships and bills the transfer order at the plant
- Immediately: inventory is removed from the plant, and the ERP treats the transfer as "complete" from an accounting perspective
- For many 3PLs, inventory appears on-hand at the 3PL immediately after billing — even if the truck is still on the road

**This is the source of "phantom inventory."**

**The gap (EDI 3PLs):**

- ERP expects a 943 (Warehouse Shipping Order), then a 944 (Receipt confirmation) later
- In practice, inventory may already appear "available" before the 944
- The 944 is used mostly for reconciliation / adjustment
- If a 944 is delayed or missing, inventory may double temporarily and manual cleanup is required

**The gap (Non-EDI 3PLs):**

- No automated receipt confirmation
- Billing paperwork or email acts as the trigger
- ERP has no signal when the truck actually arrives
- Visibility relies on dates, human confirmation, and sometimes assumptions ("it's probably there by now")

**When it resolves:**

- EDI 3PL: 944 confirms receipt, ERP reconciles quantities
- Non-EDI 3PL: Someone emails or calls, accounting or inventory team manually adjusts if needed

**Net effect:**

| Moment | ERP Thinks | Reality |
|---|---|---|
| After ship | Inventory exists at 3PL | Truck may still be en route |
| During transit | Inventory "available" | No physical access |
| After receipt | Usually correct | But depends on EDI accuracy |

**This is why:**

- Orders can allocate against inventory that hasn't arrived
- Freezer capacity and docks get overloaded unexpectedly
- Night/weekend calls spike

---

### 3. 3PL → Plant / 3PL → 3PL: Inventory Is Unknowable

**What happens today:**

**EDI 3PLs:**

- EDI 945 (Shipping Advice) is the key signal
- When received, ERP knows inventory left the 3PL and decrements from origin

**Non-EDI 3PLs:**

- ERP often does NOT know immediately
- Trigger is: BOL email, manual billing entry, or someone noticing after the fact
- There is no real-time system signal

**The gap:**

- Same limbo problem as Plant → Plant
- Even worse visibility because the origin is outside Seaboard's control
- Transit time varies widely
- On-yard status is usually unknown
- ERP state: inventory gone from origin, not present at destination, no structured in-transit representation

**When it resolves:**

- Plant destination: Carlisle scan, inventory increases
- 3PL destination: 944 (EDI) or manual update

**Net effect:**

- ERP awareness is reactive, not proactive
- In-transit knowledge lives in emails, Excel, and people's heads

---

## Current-State Pain Points

| Pain Point | Impact |
|---|---|
| **No in-transit state in the ERP** — The system only understands "here" or "there." The real world has a third position — "on the way" — and it's invisible. | Planners cannot see inventory that is moving between locations. |
| **Phantom inventory (Plant → 3PL)** — ERP shows inventory on-hand at the 3PL before the truck arrives | Orders allocate against inventory that isn't physically accessible. |
| **Reactive awareness (3PL-originated shipments)** — ERP may not know a 3PL shipped until hours or days later, especially for non-EDI 3PLs | Inventory decisions are made without knowing what's already moving. |
| **Manual tracking** — Coordinators maintain spreadsheets, call carriers, and email 3PLs to determine status | High effort, error-prone, doesn't scale, and fails on nights/weekends. |
| **Overproduction** — Production planners don't know what's already in-transit, so they build product that's already on the way | Direct cost impact from unnecessary production runs. |
| **Inbound planning failures** — Dock space, labor, and freezer capacity can't be planned without knowing what's arriving | Congestion, delays, and spoilage risk at receiving locations. |
| **Stock close reconciliation** — In-transit inventory is unaccounted for during inventory close processes | Reconciliation takes longer and introduces errors. |
| **Night/weekend risk** — Fewer people available + same manual process dependency = higher risk of missed or delayed information | Operational exposure is highest when staffing is lowest. |

---

## What Is Intentionally Deferred

- Detailed system integration mapping (which APIs, which EDI segments, which AS400 tables)
- Platform or technology selection
- Architecture, data model, or build approach
- Scope validation with stakeholders (this is documented, not yet validated)
- Distinction between product types (fresh vs. frozen) and their different risk profiles
- Cost or effort estimation
- Carrier/GPS/tracking integration
- Customer-facing shipment visibility (this is internal transfers only)
