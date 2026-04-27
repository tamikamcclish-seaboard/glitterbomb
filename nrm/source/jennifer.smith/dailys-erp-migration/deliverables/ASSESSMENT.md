# Daily's ERP Migration — Assessment Document

**Project:** Daily's Modernization — M3 → JD Edwards + P2P (Azure)  
**Status:** Discovery / Assessment  
**Created:** April 1, 2026  
**Last Updated:** April 1, 2026  
**Sources:**  
- Initial discussion meeting transcript — March 31, 2026 (Jennifer Smith, Rebecca Sullivan, Tim)  
- Daily's Five Year Plan — EP Edits (Jan 2023)  
- JDE vs. M3 Options for Daily's (July 2024)  
- Slides from JDE Assessment for Daily's (Grant Thornton)  
- Dailys Transformation Options Document (Tammy Ault, Oct 2025)  
- Options Compared spreadsheet  
- System Choices — SBF and DPM spreadsheet  
- Discussion Diagram for Daily's AP/GL/Procurement/Maintenance in JDE (Visio export)  
- Seaboard Manufacturing CAT2–M3 Specification v0.5  
- Daily's Transformation Capability-System Mapping (Enterprise Architecture)

---

## 1. Executive Summary

Daily's currently runs on M3 ERP, which is approaching end-of-life. The decision has been made to migrate everything off M3 using a Big Bang approach (Daily's preference). Financial modules (GL, AP, Procurement, Maintenance) will move to JD Edwards. Order-to-cash, manufacturing, logistics, and inventory functions will move to a modernized version of the P2P platform — though which version and how it integrates with the existing Foods P2P is a key open question.

This assessment project is intended to provide clarity on scope, process differences between Daily's and Foods, and realistic planning for execution in 2028, with prep work in 2027. The immediate deadline is **August 2026** to identify any 2027 budget requirements.

---

## 2. Current-State ERP Footprint

### Current-State System Diagram

```mermaid
graph TB
    subgraph DPM["Daily's Premium Meats — Current State"]
        direction TB
        
        subgraph M3["Infor M3 (Primary ERP)"]
            direction TB
            M3_FIN["AP / GL / AR"]
            M3_FA["Fixed Assets"]
            M3_SO["Sales Order / Sales History"]
            M3_PRICE["Pricing / Accrual Pgms"]
            M3_INV["Inventory Mgmt / Costing"]
            M3_MFG["Manufacturing Orders (MOs)"]
            M3_PROC["Procurement / PO Entry"]
            M3_MAINT["Maintenance"]
            M3_CUST["Customer Master / Item Master"]
            M3_FREIGHT["Freight Mngt"]
            M3_CLAIMS["Claims"]
            M3_IC["Invoicing / Credit Check"]
        end

        subgraph CAT2["CAT2 (Shop Floor / WMS)"]
            direction TB
            CAT2_MFG["Manufacturing Execution"]
            CAT2_INV["Inventory (System of Record)"]
            CAT2_RCV["PO Receiving"]
            CAT2_SHIP["Shipment Prep / Pick-Pack"]
            CAT2_SCAN["Scanning / Handhelds"]
            CAT2_ITEM["Item Master (duplicate)"]
        end

        subgraph MG["Mercury Gate"]
            MG_LOADS["Manage Loads / Transportation"]
        end

        subgraph ISUITE["iSuites"]
            IS_FA["Fixed Assets (planned)"]
        end
    end

    subgraph MANUAL["Manual / Outside ERP"]
        MAN_COST["Cost & Price Calculation"]
        MAN_PROD["Production Planning (Spreadsheets)"]
        MAN_PICK["Build / Pick Load Sheet"]
        MAN_ANAL["Cost & Sales Analysis"]
    end

    subgraph EXTERNAL["External Integrations"]
        EDI_CUST["EDI — Customer POs"]
        VENDORS["Suppliers / Vendors"]
        CUSTOMERS["Customers"]
    end

    M3_MFG -- "MOs via ION (Print flag trigger)" --> CAT2_MFG
    CAT2_MFG -- "Production Issues (ingredients, excl packaging) every 5 min batch" --> M3_INV
    CAT2_MFG -- "Production Reports (FG output + by-products)" --> M3_INV
    CAT2_INV -- "Physical Inventory Reconciliation (SBD_ItemInventory BOD)" --> M3_INV
    M3_PROC -- "PO data" --> CAT2_RCV
    CAT2_RCV -- "Receipts" --> M3_INV

    M3_SO -- "Orders to tie to loads" --> MG_LOADS
    MG_LOADS -- "Load info & confirmations" --> M3_SO

    EDI_CUST -- "Customer POs" --> M3_SO
    M3_IC -- "Invoices" --> CUSTOMERS
    VENDORS -- "Supply" --> M3_PROC
    M3_FIN -- "Payments" --> VENDORS

    MAN_PROD -. "Schedule (manual)" .-> CAT2_MFG
    MAN_COST -. "Price sheets (weekly upload)" .-> M3_PRICE

    style M3 fill:#4a86c8,color:#fff,stroke:#2d5a8a
    style CAT2 fill:#e8963e,color:#fff,stroke:#b06d1e
    style MG fill:#6ab04c,color:#fff,stroke:#3d7a1e
    style ISUITE fill:#9b59b6,color:#fff,stroke:#6c3483
    style MANUAL fill:#f5f5f5,color:#333,stroke:#999
    style EXTERNAL fill:#ecf0f1,color:#333,stroke:#bdc3c7
    style DPM fill:#f9f4e8,color:#333,stroke:#d4a843
```


The following captures what Daily's runs today, based on the JDE Assessment slides, CAT2-M3 specification, and Daily's Phases v4 diagram (Page 1 — Current State).

### Current-State System Layout (from Phases v4)

**6 systems in play today:**

| System | Daily's Capabilities | Foods Capabilities |
|---|---|---|
| **M3** | AP, GL, AR, Inventory, Fixed Assets, Costing, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Manufacturing, EDI, Customer PO | *(Foods does not use M3)* |
| **CAT2** | Manufacturing, Inventory, PO Receiving | Manufacturing, Inventory, PO Receiving |
| **JDE** | *(not yet)* | AP, GL, AR, Inventory, Fixed Assets, Costing, Proc & Maint, PO Receiving, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr |
| **OMS** | *(not used by Daily's)* | Invoicing, Credit Check, Dist Orders, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Inventory, Costing, EDI, Customer PO, 3PL, Invoicing |
| **Mercury Gate (MG)** | Manage Loads | Manage Loads |
| **iSuites** | *(planned — Fixed Assets)* | Fixed Assets |
| **Carlisle** | *(not yet)* | Manufacturing, Inventory |
| **P2P** | *(not yet)* | *(not yet — future state)* |

**Key observation:** Daily's is entirely on M3 + CAT2 + MG today. Foods is on JDE + OMS + CAT2/Carlisle + MG. The two entities share almost no systems currently, which is a core driver for the modernization effort.

### Infor M3 (Primary ERP)
- **Financials** — General Ledger, Accounts Payable, Accounts Receivable
- **Item Master & Cost Tracking** — item definitions, cost buildup
- **Product Data Management** — BOM definitions, formulas
- **Sales Order Processing** — order entry, order management
- **Procurement** — purchase orders, vendor management, 3-way match
- **Manufacturing Work Orders** — creation of manufacture orders (MOs), print flag triggers send to CAT2
- **Inventory Management** — issues, adjustments, balances, stock close
- **Ship Confirmation** — shipment confirmation back from CAT2/logistics
- **Fixed Assets** — currently on iSuites (same as SBF); knowledge risk: Angie who manages iSuites retired July 2024

### CAT2 (Shop Floor / WMS)
- **Item Master** — separate item master (duplication with M3)
- **Inventory Quantity Tracking** — system of record for all inventory
- **Work Order Processing** — receives MOs from M3, executes production
- **Shipment Preparation** — pick/pack/ship
- **Process Automation** — scanning, handhelds
- Integration with M3 via ION middleware (BODs, MEC mappings)
- Catch-weight handling (5-decimal precision in CAT2, variable in M3)
- Serialization at case/product level
- Production issue/report transactions sent to M3 on 5-minute batch schedule

### Mercury Gate (Transportation)
- Daily's is already using Mercury Gate for transportation/logistics management
- M3 sends orders to be tied to loads; load info & confirmations sent back to M3
- Moved to MG as of Q4 2024

### Manual / Outside Core Systems
- **Cost and Price Calculation** — handled manually
- **Production Planning and Scheduling** — spreadsheets, not using M3 planning
- **Build / Pick Load Sheet** — manual process
- **Cost and Sales Analysis** — outside ERP

### Not Currently Available (Gaps in Current Systems)
- Quality Assurance (available in upgraded CAT2)
- Material Requirements Planning / MRP
- Commitment Tracking
- Manufacturing Routings
- Multi-level or process BOMs
- Item Reclassification (available in upgraded CAT2)

### Key Integration Details (CAT2 ↔ M3)
From the CAT2-M3 Specification v0.5:
- MOs trigger from M3 to CAT2 when the "Print" flag is set
- ION filters route MOs to the correct CAT2 facility
- Production Issues: CAT2 → M3 (ingredient consumption, excludes packaging materials which are backflushed in M3)
- Production Reports: CAT2 → M3 (finished goods output, including by-products)
- Un-issue/un-report supported while MO is open in M3
- CAT2 manufacture date = M3 pack date (used for expiration calculation)
- Overruns handled via CAT2 MTI module (Make To Inventory); CAT2-created MOs get facility prefix (e.g., MSL1234)
- Physical inventory reconciliation: CAT2 sends inventory counts to M3 via custom SBD_ItemInventory BOD
- Scope includes both Seaboard Foods and Daily's divisions

### Discovery Questions (from Phases v4, Page 9)

The following detailed discovery questions were documented in the Phases v4 artifact. These should be used as an interview guide during assessment workshops:

**Procurement (all items — MRO, packaging, ingredients, other):**
- PO entry — which system?
- PO approval — which system?
- PO receipts / reversals — which system?

**Manufacturing:**
- Mfg work order entry
- Mfg inventory issues
- Mfg inventory completions
- WO labor reporting / backflush
- Scrap

**Inventory:**
- Adjustments
- Transfers (in-plant and between plants)
- On-hand balances

**Product Data Management:**
- BOMs
- Routers
- Item costing

**Distribution:**
- EDI
- Sales order entry
- Pricing
- Pick/Pack/Ship
- Transportation

**Equipment Maintenance:**
- MRO inventory issues
- Labor tracking
- Preventive maintenance schedules
- Maintenance work order entry and processing
- Model WO setup and maintenance

**Cross-cutting questions:**
- For processes completed in CAT2, is some or all data interfaced to M3 (e.g., PO receipts, inventory issues)?
- Is reporting currently handled in M3, CAT2, or both?
- Are there future plans to replace CAT2 with Cloud Inventory (CI) for functions CI is being implemented for across Foods?
- Is there data normalization/standardization needed for Item Master data against the current JDE dataset?

---

## 2C. Target Final State (from Phases v4)

**Source:** Daily's Phases v4, synthesized from final phase diagrams (Pages 7-9, 17)

In the final state, Daily's operates on 5 systems (M3 and OMS are eliminated):

| System | Daily's Final State Capabilities | Foods Final State Capabilities |
|---|---|---|
| **JDE** | AP, GL, Proc & Maint, Fixed Assets (via iSuites) | AP, GL, Proc & Maint, Fixed Assets (via iSuites) |
| **P2P** | Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Invoicing, Credit Check, Dist Orders, AR, Costing, Mfg Planning, EDI, Customer PO, 3PL | Sales Order, Sales History, PPA/Mfg Planning, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Invoicing, Credit Check, Dist Orders, AR, Costing, WIM/Inv, EDI, Customer PO, 3PL |
| **CAT2** | Manufacturing, Inventory, PO Receiving | *(replaced by Carlisle)* |
| **Carlisle** | *(not used)* | Manufacturing, Inventory, PO Receiving |
| **Mercury Gate** | Manage Loads | Manage Loads |
| **iSuites** | Fixed Assets | Fixed Assets |
| **M3** | **ELIMINATED** | **N/A** |
| **OMS** | **N/A** | **ELIMINATED** |

**Key insights from final state:**
- **P2P becomes the dominant system** for both Daily's and Foods — handling order-to-cash, pricing, invoicing, AR, claims, freight, distribution, costing, and master data
- **JDE is financials + procurement only** (AP, GL, Procurement, Maintenance) — shared by both entities
- **CAT2 stays for Daily's** shop floor manufacturing and inventory (not replaced by Carlisle)
- **Carlisle stays for Foods** shop floor manufacturing and inventory
- **Mercury Gate** continues for transportation/load management for both
- **Mfg Planning / PPA** moves to P2P for both entities
- **AR, Invoicing, Credit Check** all move to P2P (enables "one invoice" vision)
- **Customer Master and Item Master** are consolidated in P2P (enterprise-wide)

### 9-Phase Migration Summary

The Phases v4 document defines 9 phases of migration. Per your direction, the assessment focuses on Current State and Final State. The intermediate phases are documented in the source artifact for reference when execution planning begins.

| Phase | Key Daily's Changes |
|---|---|
| Step 1 | Daily's loads move to Mercury Gate; Foods Claims/WIM/PPA to P2P |
| Phase 2 | Daily's AP/GL to JDE; Proc & Maint to JDE; Fixed Assets to iSuites; PO Receiving to JDE; Customer/Item Master changes |
| Phase 3 | Daily's MFG Planning begins; Carlisle comes online for Foods |
| Phase 4 | Daily's AR/Invoicing to P2P; Claims to P2P |
| Phase 5 | Daily's Sales Order, Pricing, Accrual Pgms, Credit Check, Costing to P2P; M3 Sales/Pricing/Accruals removed |
| Phase 6 | Daily's Mfg Orders to P2P; Distribution Orders; Freight Mngt to P2P |
| Phase 7 | Daily's Claims to P2P; remaining M3 capabilities removed |
| Phase 8-9 | M3 fully decommissioned; final cleanup and stabilization |

---

## 2B. Capability-System Mapping (Enterprise Architecture)

**Source:** Daily's Transformation Capability-System Mapping spreadsheet (3 sheets)

### Sheet 1 — System Responsibility Matrix (Current → Phase 1 → End State)

This matrix maps every business capability to which system owns it across three states. Key notation: **S** = Seaboard Foods/STF/Triumph, **D** = Daily's, **S/D** = both.

**Current State systems:** JDE, CAT2, Carlisle, OMS, WIM, M3  
**End State systems:** JDE, CAT2, Carlisle, OMS, P2P, M3 (off)

| Capability | Current State Owner(s) | End State Owner(s) | Notes |
|---|---|---|---|
| **Purchase — Create PO (MFG items)** | JDE (S), CAT2 (D?), M3 (D) | JDE (S/D) | Daily's POs consolidate to JDE |
| **Purchase — Create PO (Non-MFG items)** | JDE (S), CAT2 (D?), M3 (D) | JDE (S/D) | |
| **Purchase — PO MFG Visibility** | JDE (S), CAT2 (D) | JDE (S/D), CAT2 (D) | CAT2 retains visibility for Daily's |
| **Purchase — PO Non-MFG Visibility** | JDE (S), CAT2 (D) | JDE (S/D) | |
| **Purchase — Create PO Copack** | JDE (S), OMS (S) | JDE (S/D) | |
| **Purchase — PO Visibility Copack** | JDE (S), OMS (S) | JDE (S/D), P2P (S/D) | |
| **Receive — MFG Items** | JDE (S), CAT2 (D) | JDE (S), CAT2 (D?) | Receiving stays split |
| **Receive — Non-MFG Items** | JDE (S), M3 (D) | JDE (S/D) | Consolidated in JDE |
| **Receive — Copack** | JDE (S), Carlisle (S) | JDE (S), CAT2 (D?) | |
| **Inventory Visibility — MFG Items** | JDE (S), CAT2 (D), M3 (D) | JDE (S/D), CAT2 (D) | |
| **Inventory Visibility — Copack Items** | JDE (S), CAT2 (D), Carlisle (S), OMS (S), WIM (S), M3 (D) | JDE (S/D), CAT2 (D), P2P (S/D) | Most complex — 6 current systems |
| **Inventory Visibility — FG/Distribution/Return/WIP** | CAT2 (D), Carlisle (S), OMS (S), WIM (S), M3 (D) | CAT2 (D), Carlisle (S), P2P (S/D) | M3 eliminated; P2P takes over OMS/WIM role |
| **Inventory Visibility — Non-MFG Items** | JDE (S), M3 (D) | JDE (S/D) | |
| **Inventory Management** | Same pattern as visibility | Same pattern | Management follows same system allocation as visibility |

**Key insight:** In the end state, Daily's MFG items stay in **CAT2** for shop floor/inventory detail, with **JDE** as the financial system of record. P2P takes over from OMS/WIM for finished goods, co-pack, and distribution. M3 is eliminated entirely.

---

## 3. Migration Direction

| Component | Current System | Target System | Confidence |
|---|---|---|---|
| GL, AP, Financials | M3 | JD Edwards | High |
| Accounts Receivable | M3 | P2P (shared with Foods) | High |
| Procurement | M3 | JD Edwards | High |
| Maintenance | M3 | JD Edwards | High |
| Fixed Assets | iSuites | iSuites (same as SBF) | Medium |
| Order to Cash | M3 + AS400/P2P | P2P (modernized) — **which version is TBD** | Medium |
| Shipping & Logistics | M3 + Mercury Gate | P2P + Mercury Gate (or successor TMS) | Medium |
| Inventory Management | M3 + CAT2 | P2P (modernized) | Medium |
| Production Planning | M3 (underutilized) + spreadsheets | **TBD — not on current P2P roadmap, must be added** | Low |
| Manufacturing / BOM | M3 (MOs) + CAT2 (execution) | P2P PPA or rebuild — TBD | Low |
| Quality / Production | Cat Squared | **Staying (likely) — or migrating to Carlisle** | Low |
| Shop Floor / WMS | CAT2 | Carlisle (recommended by Grant Thornton) or upgraded CAT2 | Medium |
| Customer Master | M3 | P2P Suite — Enterprise Customer Master (shared with Foods) | High |
| Item Master | M3 + CAT2 (duplicated) | P2P Suite — Enterprise Item Master (shared with Foods) | High |
| EDI | M3 (being redone now) | Orderful (new platform) | Medium |
| Invoicing | M3 | P2P Suite (shared with Foods — enables one invoice) | High |
| Credit Check | M3 | P2P Suite (shared with Foods) | Medium |
| Claims | Unknown | P2P Suite Claims module | Medium |
| Pricing / Costing | M3 + manual | P2P Pricing + P2P Costing | Medium |
| Freight Management | M3 | P2P Freight Management | Medium |

---

## 4. Business Context

- **Ownership:** Daily's is 50/50 joint venture — Triumph + Seaboard Foods (same structure as STF)
- **Plants:** 3 locations (Salt Lake City area, St. Joe area, 3rd unconfirmed)
- **Product type:** Cured/processed meat (primarily bacon) — traditional BOM manufacturing, **not** hog disassembly
- **Production model:** Made-to-order; significantly simpler than Foods
- **Shelf life:** Long (cured products) — enables end-of-week batch shipping pattern
- **Exports:** Minimal to none; what exists may route through Foods
- **3PL EDI:** None (simplifies logistics integration)
- **Pricing:** Single market (belly/bacon), weekly price sheets uploaded by Helen into M3, cents-per-pound based (M3 struggled with this format)
- **Company field:** Purva built company distinction into most P2P tables — helpful for future multi-company support

---

## 5. Critical Process Differences — Daily's vs Foods

| Area | Foods | Daily's | Impact |
|---|---|---|---|
| **Order timing** | Last-minute orders, produce & ship quickly | Orders finalized early in week, staging starts Monday for end-of-week ship | High — fundamentally different fulfillment cadence |
| **Manufacturing** | Disassembly (hog → primal cuts), variable yield | Traditional BOM assembly, made-to-order | High — different production logic |
| **Shelf life** | Short (fresh), 3 days matters | Long (cured bacon), days don't matter | Medium — impacts inventory/shipping rules |
| **Pricing** | Multiple markets, complex factors across carcass | One market (belly), weekly price sheets | Medium |
| **Warehouse / 3PL** | Tightly integrated with Carlisle, 3PL EDI | No 3PL EDI, simpler warehouse needs | High — Foods integrations don't apply |
| **Company hierarchy** | 3 companies, product ownership tied to company throughout lifecycle | 3 plants, but unclear if same autonomy needed | Medium — needs investigation |
| **Exports** | Significant export business | Minimal / none | Low |
| **Claims** | Full module with approval workflow | Unknown process — may not exist formally | Medium |

---

## 6. "One Order, One Truck, One Invoice" Vision

McLean's long-term business vision, raised again in recent leadership conversations.

**Key findings from discussion:**
- **90% of the need** is actually Foods virtual warehouse consolidation (same plant, multiple virtual warehouses) — not a Daily's issue
- Only ~10% involves Daily's crossover
- **"One truck" is the constraint breaker** — geographically impractical in most cases (e.g., Oklahoma plants to Salt Lake City to add bacon)
- St. Joe location is the most feasible for combined shipments
- Purva's framing: current OMS is a *fulfillment* system, not an *ordering* system. Need Amazon-style front-end (one order in, multiple fulfillments on the backend, transparent to customer)
- Physical and manual process differences (not just system limitations) are the real blockers

**Assessment role:** Document the constraints clearly and present to business for their decision. IT does not need to solve this — just clarify the trade-offs.

---

## 7. Architecture & Transformation Options

### 7A. P2P Integration Approach (from March 2026 Discussion)

#### Option A: Retrofit Daily's into Existing Foods P2P
- Code is built from Foods perspective with no Daily's hooks
- Every change would require dual testing (Foods + Daily's)
- **Risk: High** — Tim flagged this as "not really possible"

#### Option B: Build Separate "Daily's Version" of P2P *(Jennifer's lean)*
- Same platform/suite, but separate codebase for Daily's
- Ontology layer handles data connections between entities
- "Way less complicated"
- Still lives within the P2P ecosystem

#### Option C: Force into Current OMS Framework
- Jennifer: "makes me the most nervous"
- Highest integration risk

**No decision has been made** — the assessment must inform this choice.

### 7B. Previously Evaluated JDE Options (July 2024)

Grant Thornton assessed four options for JDE implementation:

| Option | Description | Duration | Cost | Recommendation |
|---|---|---|---|---|
| **1 — Partial JDE** | GL, AP, Procurement, Inventory, Maintenance in JDE. Leave Mfg, Sales, Transport in M3/CAT2 interim. Move to Carlisle/P2P/MercuryGate later. | 15-18 months | $1.8-2.0M | Complex integrations between JDE↔M3↔CAT2; longest timeline |
| **2 — Stay on M3** | No change | N/A | N/A | Ongoing M3 support risk; longest path to "to-be" vision |
| **3 — Full JDE + CAT2** | All processes in JDE (except Transport→MercuryGate). Keep CAT2 for shop floor. Move to Carlisle/P2P later. | 11-12 months | $2.2-2.4M | Integrated system; needs CAT2↔JDE integration |
| **4 — Full JDE + Cloud Inventory (CI)** | All processes in JDE. Replace CAT2 with CI (prebuilt JDE integration). Move to Carlisle/P2P later. | 10-11 months | $2.0-2.2M | Highest change at once; cleanest integration |

**Note:** Costs above exclude licensing. Grant Thornton recommended upgrading CAT2 and integrating with JDE (Option 3) based on Daily's experience with CAT2.

**JDE modules identified as needed:** Financials (GL, AR, AP, Fixed Assets), Sales Order Processing, Procurement, Manufacturing/PDM, Inventory Management, MRP/Requirements Planning, Quality Management, Advanced Warehousing (potential).

### 7C. Transformation Sequencing Options (Tammy Ault, Oct 2025)

Four transformation sequencing options were analyzed. **Option 2 was recommended:**

| Option | Approach | Verdict |
|---|---|---|
| **1** | Build backlogs for Foods and Daily's separately (parallel teams) | Fastest start; highest resource demand |
| **2 (Recommended)** | Complete Daily's requirements after Foods requirements for each module (same team carries forward) | Best knowledge transfer; "jump start" vs "cold start"; effort can begin pre-2029 |
| **3** | Complete entire Foods transformation, then begin Daily's | Most focused; but longest Daily's timeline; highest M3 EOL risk |
| **4** | Stand up EA & Process Engineering team to document Daily's conceptually first | Preserves Foods focus; conceptual work starts early; but backlog build delayed post-2029 |

**Key resource roles identified:** Project Manager, Business Analyst, Designer/Software Engineer, M3 SME, CAT2 SME, Developers, Grant Thornton, Application Architect, Data Architect, ETL Developer, QA/Testers

**System/integration considerations flagged:** M3, iSuites, CAT2, JDE, Data Migration, Configuration, Master data vs. transactional data, Historical data, Gaps between Foods and Daily's manufacturing

### 7D. Phased Migration Groupings (System Choices — SBF and DPM)

The most detailed phasing plan identified 7 groups:

| Group | Components | Key Dependencies |
|---|---|---|
| **1** | Procurement & Maintenance (Foods done); WIM; PPA; Claims; Daily's Transportation → Mercury Gate | Foods already completed for SBF; Daily's on MG as of Q4 2024 |
| **2** | Enterprise Customer Master; Enterprise Item Master; Daily's GL/AP → JDE; Fixed Assets → iSuites; Daily's Procurement & Maintenance → JDE | Customer & Item Master are prerequisites for AR/Invoicing |
| **3** | AR/Invoicing → P2P (both Foods & Daily's); Credit Check → P2P | Requires consolidated Customer Master, Item Master; AP/GL must be in JDE first; enables "one invoice" |
| **4** | Sales Order System (SOS) → P2P; Costing; Accrual Programs; Pricing; Claims → P2P | SOS replaces both M3 and OMS order entry; sales history moves with SOS; longest duration effort |
| **5** | Freight Management → P2P; Distribution Orders (DOS) → P2P | Freight allocation, rate management, GL posting |
| **6** | Manufacturing Orders → P2P PPA; WIM for Daily's | Depends on P2P PPA being ready |
| **7** | M3 turned off; OMS turned off | End state — consider CAT2 → Carlisle migration at this point |

**Key assumptions from Group 3 (AR/Invoicing):**
- SBF receives all cash, applies cash, distributes cash
- SBF applies cash
- Need to keep track of owner % on each invoice (revenue perspective — STF 50/50 split)
- One lockbox

**Key requirements from Group 4 (SOS):**
- Need to show cost buildup on order before invoice
- Need logging for all order changes (who, when, why)
- Credit checking occurs in SOS
- All EDI integrations with sales orders
- All USDA/MPR integrations

---

## 8. Timeline & Constraints

| Milestone | Target Date | Notes |
|---|---|---|
| Initial discussion (this meeting) | March 31, 2026 | Done |
| Assessment scope & outline | April 2026 | Jennifer to produce |
| 2027 budget items identified | **August 2026** | **Only hard deadline** — must know what 2027 spending looks like |
| Assessment completion | Rest of 2026 | Treat as formal assessment project |
| Current Damco work (Foods P2P modernization) | In progress | TMS finishing July 2028 |
| 2027 | Solid prep work, detailed planning | |
| 2028 | Execution starts | Could overlap with HPS |

**History:** 4+ years of starts and stops on Daily's migration. Conversations since at least 2022 (with Purva). Doug wants a real plan this time.

---

## 9. People & Roles

| Person | Role / Relevance |
|---|---|
| **Jennifer Smith** | IT leadership; driving assessment|
| **Rebecca Sullivan** | Business Analyst |
| **Tim Wikle** | Legacy systems/architecture knowledge; AS400/Daily's history |
| **Doug Engleman** | Leadership; wants to see a plan after 4 years of fits/starts |
| **Jennifer Davis** | Project manager — will be brought in after scope is defined |
| **Earl Jacobs** | Enterprise Architect|
| **Frank Keleman** | Director Enterprise Architect |
| **David Blood** | Business Analyst |
| **Kevin Brown** | Business Analyst |
| **Helen Craw** | Daily's SME |
| **Tammy Ault** | Sr Solution Delivery Manager |
| **Angie Childs** | Corporate JDE Admin; iSuites/Fixed Assets knowledge |
| **Grant Thornton** | External consultants; JDE Implementation Partner |

---

## 10. Documentation & Tools

| Item | Status |
|---|---|
| Prior Daily's docs (Grant Thornton, OMS transition, Visios) | Collected in OMS Leadership Team SharePoint → Enterprise Planning → Daily's folder |
| Daily's Five Year Plan — IT Slide (Jan 2023) | Single solution platform timeline through 2026-2027 |
| JDE vs. M3 Options (July 2024) | 4 options evaluated by Grant Thornton with costs/timelines |
| JDE Assessment Slides (Grant Thornton) | Current ERP footprint, planned JDE footprint, recommendations |
| Dailys Transformation Options (Tammy Ault, Oct 2025) | 4 sequencing options; Option 2 recommended |
| Options Compared spreadsheet | Risk/benefit matrix across all 4 transformation options |
| System Choices — SBF and DPM | Detailed 7-group phased migration plan with dependencies |
| AP/GL/Procurement/Maintenance Discussion Diagram (Visio→PDF) | Future-state architecture showing M3→JDE data flows, integration points |
| CAT2-M3 Specification v0.5 | Detailed manufacturing integration spec (production issue/report, inventory reconciliation, BOD mappings) |
| Daily's Transformation Capability-System Mapping | **Reviewed** — 3-sheet workbook: (1) System responsibility matrix across Current/Phase 1/End State, (2) empty, (3) P2P module roadmap 2024–2033 |
| Daily's Phases v4 (Visio → PDF) | **Reviewed** — 20-page document: Current state (p1), 9 migration phases (p2-8, 12, 14-15, 17), discovery questions (p9), EA standards (p11, 13, 16) |
| Damco to-be documentation | Will be produced per module as they complete builds; **no as-is documentation** from Damco |
| Damco pseudo code | Lives in Revit IT tools; available on request for specific scenarios but not bulk export |
| X Analysis | Can pull business rules from Synon/RPG code on AS400 |
| AS400 P2P codebase | ~7 million lines of Synon/RPG code |
| AI code analysis | Discussed as potential approach — proof of concept needed |

---

## 11. Gaps — What Is Unknown

See [GAPS.md](GAPS.md) for the full gaps register (23 items).

---

## 12. Action Items

See [ACTION-ITEMS.md](ACTION-ITEMS.md) for the full action items register (9 items).

---

## 13. Assessment Process Areas

The following areas need to be evaluated through the assessment. For each, the team should document:
1. **How it works today** (in M3 / AS400 / manual)
2. **How it differs from Foods**
3. **Where it should land** (JDE, P2P, rebuild, or other)
4. **Key risks and dependencies**

### JD Edwards Track
- [ ] General Ledger
- [ ] Accounts Payable
- [ ] Procurement
- [ ] Maintenance
- [ ] Fixed Assets (iSuites — confirm approach; knowledge gap from Angie's retirement)

### P2P / Custom Build Track
- [ ] Order Management / Order to Cash
- [ ] Sales Order System (SOS) — replaces M3 and OMS order entry
- [ ] Pricing & Sales Programs
- [ ] Costing
- [ ] Accrual Programs
- [ ] Shipping & Logistics
- [ ] Distribution Orders (DOS)
- [ ] Freight Management
- [ ] Inventory Management
- [ ] Warehouse Management (WIM)
- [ ] Production Planning & BOM (PPA)
- [ ] Invoicing & Accounts Receivable
- [ ] Credit Check
- [ ] Fees & Payments
- [ ] Customer Claims
- [ ] Enterprise Customer Master (shared with Foods)
- [ ] Enterprise Item Master (shared with Foods)

### Shop Floor / Manufacturing Execution
- [ ] CAT2 upgrade vs. Carlisle replacement
- [ ] CAT2 ↔ target system integration (currently ION/BOD-based with M3)
- [ ] Quality Assurance capability (not in current CAT2)
- [ ] MRP / Requirements Planning (not available today)

### Cross-Cutting Concerns
- [ ] Company Hierarchy & Multi-Entity Structure
- [ ] Historical Data Migration vs. Fabric Archival (master data, transactional, configuration)
- [ ] EDI (Customer) — Orderful Integration
- [ ] "One Order, One Truck, One Invoice" Vision
- [ ] Cat Squared vs Carlisle Decision
- [ ] Integration Architecture (P2P ↔ JDE ↔ CAT2/Carlisle ↔ Mercury Gate)
- [ ] USDA / MPR Compliance Integrations
- [ ] Data Conversion — M3 to JDE (cost center mapping, vendor mapping for brokers/buyers groups/customer rebates)
- [ ] Inventory Costing Model (lot vs. location level mismatch between current systems)

---

*This is a living document. Update as gaps are filled and decisions are made.*
