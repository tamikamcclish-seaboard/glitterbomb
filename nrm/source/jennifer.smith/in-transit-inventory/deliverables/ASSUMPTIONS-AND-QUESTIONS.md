# In-Transit Inventory Visibility — Assumptions & Open Questions

**Project:** In-Transit Inventory Visibility  
**Status:** Discovery Spike — Week 3  
**Created:** April 13, 2026  
**Purpose:** Document every assumption the concept screens rely on and the open questions that must be answered before build.

---

## 1. Transfer Entry Into In-Transit

**What the screen assumes:** Every transfer shows up in the dashboard the moment it ships.

| # | Question | Why It Matters |
|---|---|---|
| 1.1 | When exactly does Carlisle's billing/ship event fire? Is it real-time, batched (every X minutes), or end-of-shift? | If batched, transfers could ship and not appear for hours. The "Age" column would be wrong. |
| 1.2 | Does Carlisle's ship event contain all the fields we need? (Transfer order #, origin, destination, items, quantities, weights, BOL, carrier, load ID) | If any field is missing, columns on the dashboard go blank or the detail panel is incomplete. |
| 1.3 | For EDI 3PLs, how quickly does the 945 (Shipping Advice) arrive after physical shipment? Same day? Next day? Inconsistent? | If delayed, the dashboard won't show 3PL-originating transfers when they're actually moving. |
| 1.4 | Which 3PLs send 945s today? Which don't? | Need to know the split between EDI and Manual to understand how much of the dashboard is high-confidence vs. manual-entry. |
| 1.5 | For manual entries, when does the billing clerk actually enter the shipment? Same day? When they get a BOL email? Next morning? | If manual entry is delayed, inventory is "unknowable" even with the new system — we've just moved the gap from the ERP to the dashboard. |
| 1.6 | Is there a standard process for billing clerks to enter manual shipments today, or is this a new workflow? | If new, we need training, process change, and accountability. This isn't a technology question — it's a people question. |

---

## 2. Transfer Status Progression

**What the screen assumes:** Transfers move through a clean lifecycle: Shipped → In-Transit → Expected Today → On Yard → Receiving → Received.

| # | Question | Why It Matters |
|---|---|---|
| 2.1 | Is "Expected Today" derived from the lane table, or does someone set it? | The prototype assumes a lane table exists. If it doesn't, there's no way to show "Expected Today" or flag overdue. |
| 2.2 | Who builds and maintains the lane reference table? What happens when transit times change seasonally, or a new lane is added? | Without ownership, the lane table goes stale and "Expected Today" / "Overdue" become wrong. |
| 2.3 | "On Yard" — is there a business process where someone could mark this today? Who would do it? Gate guard? Receiving clerk? Dock supervisor? | The prototype shows "On Yard" as a status. If nobody will actually mark it, this status will never fire. |
| 2.4 | Would the "On Yard" action be done on a phone, a tablet at the gate, or a desktop? | Determines whether a mobile-friendly touch target is needed vs. a full-screen entry. |
| 2.5 | For Carlisle receiving scans — is receiving done all at once or over hours? | The prototype supports partial receipts, but if receiving behavior varies by plant, the logic may need to flex. |
| 2.6 | Can a transfer be canceled or redirected after shipping? | The prototype has no "Canceled" or "Diverted" status. If this happens in real life, the dashboard will show phantom in-transit records. |

---

## 3. Data Fields Shown on Dashboard

**What the screen assumes:** Every column has a reliable data source.

| # | Dashboard Column | Assumption | Question |
|---|---|---|---|
| 3.1 | Transfer # | Carlisle and OMS use the same transfer order number | Do they? Or does Carlisle have its own numbering? |
| 3.2 | Origin / Destination | There's a consistent location master (plant codes, 3PL names) shared across Carlisle, EDI, and manual entry | Is there a canonical list of location codes? Do 3PLs reference them consistently in EDI? |
| 3.3 | Items / SKU | Item numbers from Carlisle, EDI 945, and manual entry all use the same item master | Do 3PLs use Seaboard item numbers in EDI, or their own? Is a crosswalk needed? |
| 3.4 | Total Weight | Weight is captured at ship time | Is weight available from Carlisle at the transfer level? Do EDI 945s include weight? For manual entries, does the billing clerk know the weight? |
| 3.5 | Ship Date/Time | Actual ship timestamp is available | Is this the Carlisle billing timestamp, the truck departure time, or something else? How precise is it? |
| 3.6 | Expected Arrival | Calculated from ship date + lane table | Does expected arrival account for weekends, holidays, or hours of operation at the destination? |
| 3.7 | Age (days in transit) | Calculated from ship timestamp to now | If the ship event is delayed (batch or manual), age will be understated. |
| 3.8 | Source (Carlisle/EDI/Manual) | The system can distinguish how the record was created | Is this tracked today, or does it need to be added? |
| 3.9 | BOL # | Available from Carlisle and/or 3PL | Is BOL consistently captured in Carlisle ship events? Do all EDI 945s include BOL? For manual entries, does the clerk have it? |
| 3.10 | Carrier | Available from Carlisle or 3PL | Is carrier name captured in Carlisle billing? In EDI 945? For manual entries, does the clerk know the carrier? |
| 3.11 | Load ID | Available from Carlisle | Is this Carlisle-specific? Does it exist for 3PL-originated shipments? |

---

## 4. Transfer Detail Panel

**What the screen assumes:** Clicking a row gives a complete picture with line-level item detail.

| # | Question | Why It Matters |
|---|---|---|
| 4.1 | Are line items (individual SKUs per transfer) available from Carlisle at ship time? | If Carlisle only sends a header-level ship event (no line detail), the line items table in the detail panel can't be populated until receipt. |
| 4.2 | For EDI 945 — does it include line-level item detail, or just header? | Same issue. If 945 is header-only, we can't show what's on the truck until it's received. |
| 4.3 | For partial receipts — does Carlisle scan and report at the individual item/pallet level in real time, or does it batch? | The detail panel shows "2 of 3 items scanned." If receiving data batches, this partial view won't update live. |
| 4.4 | Are case counts and weights available at the line item level, or only at the transfer level? | The line items table shows cases and weight per SKU. If only totals are available, the detail panel would need to change. |

---

## 5. Overdue / Aging Alerts

**What the screen assumes:** The system can reliably flag when something is late.

| # | Question | Why It Matters |
|---|---|---|
| 5.1 | What should the overdue threshold be? Is it the same for all lanes, or does it vary? | The prototype uses the lane table expected date. Should there be a grace period (e.g., +4 hours) before flagging? |
| 5.2 | Who should be notified when a transfer is overdue? Just the planner, or also the origin site, carrier, or receiving dock? | Determines if alerts need email/Teams integration, or if the dashboard badge is sufficient. |
| 5.3 | Is there a process today for following up on overdue shipments? | If yes, this dashboard automates the trigger. If no, we're introducing a new accountability process — that's a business change, not just a screen. |
| 5.4 | For manual-source transfers, overdue is relative to the manually entered expected date. How reliable is that estimate? | If billing clerks guess at arrival dates, overdue flags will fire on bad data. |

---

## 6. Business Process Fit

**These aren't data questions — they're "does the business work this way" questions.**

| # | Question | Why It Matters |
|---|---|---|
| 6.1 | Does the Plant→3PL billing flow need to change to stop phantom inventory? If so, who owns that change? | This is ERP behavior, not dashboard behavior. The dashboard can show the truth, but the ERP will still show phantom inventory unless billing logic changes. |
| 6.2 | Will billing clerks at plants actually adopt the manual entry process? What's their incentive? What happens if they don't? | If manual entries don't happen, 3PL-originated transfers stay invisible — the core problem persists for non-EDI 3PLs. |
| 6.3 | How many non-EDI 3PLs are there today? How many transfers per week come from them? | Determines how big the manual entry problem is. If it's 5% of transfers, it's manageable. If it's 40%, it's a major workflow change. |
| 6.4 | Do all plants use Carlisle the same way? Same scanning process, same billing flow, same fields captured? | If plants have local variations, "Carlisle data" is not one uniform source — it's several. |
| 6.5 | Is there a single person or role accountable for the accuracy of in-transit data today? | If not, the dashboard may surface problems that nobody owns the resolution for. |

---

## Summary: What Must Be True for These Screens to Work

| Category | Must Be True |
|---|---|
| **Timing** | Ship events from Carlisle arrive in near-real-time (not end-of-day batch). EDI 945s arrive same-day. Manual entries happen same-day. |
| **Data** | Transfer #, origin, destination, items, quantities, weights, BOL, and ship timestamp are all available from Carlisle. EDI 945/944 include line-level detail. A location master and item master are shared across sources. |
| **Process** | A lane reference table is built and maintained. Someone marks "On Yard." Billing clerks enter manual shipments promptly. There is a follow-up process for overdue transfers. |
| **ERP** | Either the ERP billing flow changes to support in-transit state (Approach A/C), or planners accept that the dashboard and ERP will show different things (Approach B). |
