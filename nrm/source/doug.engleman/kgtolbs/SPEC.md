# SPEC.md — Canada Unit-of-Measure Conversion & Order Output (KG → LBS)

**Version:** 1.0  
**Date:** April 13, 2026  
**Status:** Draft — Pending Approval  
**Author:** 🔍 Business Analyst

---

## 1. Overview

This project delivers a web-based proof-of-concept application that enables internal users to receive, price, and acknowledge purchase orders from Canadian customers who submit order quantities in kilograms (kg). The company's internal systems operate exclusively in pounds (lbs) and currently lack the decimal precision required to represent kg-derived values accurately. The application centralizes the kg → lbs conversion with selectable decimal precision (4, 6, or full), demonstrates end-to-end order creation and export, and produces transmission-ready EDI 855 (Order Acknowledgement) and EDI 810 (Invoice) documents that carry both units of measure to support the Canadian customer relationship.

---

## 2. Domain & Capability

| Level | Classification |
|-------|----------------|
| **Level 1 Domain** | Sales |
| **Level 2 Capability** | Order Management |
| **Level 3 Sub-Capability** | *(not further subdivided in the capability map)* |

**Rationale:** The application's core workflow is receiving an inbound purchase order from a Canadian customer, applying unit conversion, acknowledging the order (EDI 855), and invoicing (EDI 810). This is an order management workflow within the Sales domain. The PoC delivery type is a constraint, not a domain override.

---

## 3. Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **Customer Service Representative (CSR)** | Internal — Sales / Order Desk | Enter or verify an incoming kg-denominated order from a Canadian customer, confirm lb equivalents, and complete the order |
| **EDI Coordinator** | Internal — Sales Operations | Validate that generated EDI 855 and 810 files are well-formed, numerically correct, and ready for transmission |
| **Sales Manager** | Internal — Sales Leadership | Review order documents (Excel, Word, PDF) for accuracy before distribution to the customer |
| **IT / QA Reviewer** | Internal — Technology | Verify conversion accuracy, precision rules, and EDI structure during PoC validation |

---

## 4. User Journeys

### UJ-1 — Configure Decimal Precision

1. User opens the application in a browser.
2. User selects a decimal precision level from a visible control: **4 decimal places**, **6 decimal places**, or **Full precision** (2.20462262185 lbs/kg — all significant digits).
3. The selected precision is applied globally to all display values, exports, and EDI output for the remainder of the session.
4. User can change the precision at any time before completing the order; all displayed values refresh immediately.

### UJ-2 — Browse and Select Items for an Order

1. User navigates to the **New Order** screen.
2. System pre-populates the customer as **Northern Protein Inc.** (or user confirms/selects the customer).
3. System displays the seed item catalog with each item's item number, description, and stored weight in kg.
4. User selects one or more items and enters a quantity for each.
5. System calculates and displays:
   - Weight in kg (stored value)
   - Weight in lbs (converted using the active precision)
   - Extended weight (quantity × unit weight) in both units
6. User reviews the line-level values before proceeding.

### UJ-3 — Review the Order Summary

1. User navigates to the **Order Summary** screen.
2. System displays order header (customer name, order date, selected precision).
3. System displays all order lines with: Item #, Description, Qty, Unit Weight (kg), Unit Weight (lb at selected precision), Extended Weight (kg), Extended Weight (lb).
4. System displays order totals in both kg and lbs.
5. User validates that on-screen values match expectations before export or completion.

### UJ-4 — Export the Order Document

1. From the Order Summary screen, user selects an export format: **Excel (.xlsx)**, **Word (.docx)**, or **PDF (.pdf)**.
2. System generates the document using the active precision setting.
3. System delivers the file to the user's browser as a download.
4. Exported document contains the same data as the on-screen Order Summary — numerically identical, same precision — including both kg and lbs columns.

### UJ-5 — Complete the Order and Generate EDI 855

1. User clicks **Complete Order** on the Order Summary screen.
2. System marks the order as complete.
3. System generates an **EDI 855 (Purchase Order Acknowledgement)** file in X12 format:
   - Acknowledges the inbound purchase order
   - Includes quantity fields in both **lbs** (internal) and **kg** (customer-facing)
   - Applies the active decimal precision to all weight values
4. System presents the EDI 855 file for download or display.
5. System logs the completion event with timestamp and precision setting used.

### UJ-6 — Generate EDI 810 Invoice

1. After order completion, user navigates to or is prompted for the **Invoice** screen.
2. System generates an **EDI 810 (Invoice)** file in X12 format:
   - References the completed order
   - Includes pricing and quantity fields in both lbs and kg
   - Applies the active decimal precision
3. System presents the EDI 810 file for download or display.
4. System logs the invoice generation event.

---

## 5. Functional Requirements

### Conversion Engine

| ID | Requirement |
|----|-------------|
| **F1** | The system SHALL use the conversion factor **1 kg = 2.20462262185 lbs** as the authoritative value for all calculations. |
| **F2** | The system SHALL support three selectable decimal precision levels: **4 decimal places**, **6 decimal places**, and **Full precision** (all significant digits of the conversion factor). |
| **F3** | The active precision setting SHALL apply uniformly to: all UI display values, all exported documents, and all EDI file weight fields. |
| **F4** | The system SHALL NOT allow a value to be converted more than once (double-conversion prevention). Once a kg value has been converted to lbs, the result is final for that item in that order. |
| **F5** | The system SHALL reject any weight input that is zero, negative, or non-numeric, and SHALL display a validation error message to the user. |
| **F6** | All conversion calculations SHALL produce the same result every time the same input and precision combination is used (deterministic/repeatable). |

### Order Entry & Display

| ID | Requirement |
|----|-------------|
| **F7** | The system SHALL display a **New Order** screen that allows the user to select items from the seed catalog and enter a quantity for each line. |
| **F8** | Each order line on the UI SHALL display: Item Number, Description, Quantity, Unit Weight (kg), Unit Weight (lbs at active precision), Extended Weight (kg), Extended Weight (lbs). |
| **F9** | The Order Summary screen SHALL display order header information (customer name, order date, precision setting) and a totals row in both kg and lbs. |
| **F10** | Changing the precision selector SHALL immediately recalculate and refresh all displayed weight values without requiring page reload or re-entry of data. |

### Export

| ID | Requirement |
|----|-------------|
| **F11** | The system SHALL export the order to **Excel (.xlsx)** format, including all columns shown on the Order Summary screen. |
| **F12** | The system SHALL export the order to **Word (.docx)** format as a formatted order document. |
| **F13** | The system SHALL export the order to **PDF (.pdf)** format. |
| **F14** | All export formats SHALL use the precision setting active at the time of export, and numeric values in exports SHALL match on-screen values exactly. |

### EDI Generation

| ID | Requirement |
|----|-------------|
| **F15** | The system SHALL generate an **EDI 855 (Purchase Order Acknowledgement)** file upon order completion, following standard X12 layout conventions. |
| **F16** | The system SHALL generate an **EDI 810 (Invoice)** file following standard X12 layout conventions. |
| **F17** | Both EDI files SHALL include weight quantity fields expressed in **lbs** (internal unit) AND **kg** (customer unit), clearly labeled with their respective unit-of-measure qualifiers. |
| **F18** | EDI files SHALL apply the active decimal precision to all weight fields. |
| **F19** | EDI files SHALL be structurally valid and transmission-ready (correct segment delimiters, element separators, and envelope segments). |

### Logging & Auditability

| ID | Requirement |
|----|-------------|
| **F20** | The system SHALL log every conversion event with: timestamp, input kg value, output lbs value, precision level used, and item number. |
| **F21** | The system SHALL log every EDI generation event with: timestamp, order reference, EDI type (855 or 810), precision level used, and success/failure status. |
| **F22** | Conversion and EDI errors SHALL be logged with a human-readable error message and SHALL surface a user-facing notification. |

### Seed Data

| ID | Requirement |
|----|-------------|
| **F23** | The application SHALL be pre-loaded with the seed item catalog defined in Section 7. |
| **F24** | The default customer for new orders SHALL be **Northern Protein Inc.** |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NF1** | **Accuracy** | All kg → lbs conversions SHALL use the full-precision factor (2.20462262185) for intermediate computation before rounding to the selected display precision. Rounding SHALL NOT be applied at intermediate steps. |
| **NF2** | **Consistency** | Identical inputs and precision settings SHALL always produce identical outputs — in the UI, in exports, and in EDI files. No rounding discrepancies between surfaces. |
| **NF3** | **Auditability** | Every conversion, export, and EDI generation event SHALL be traceable via application logs that include timestamp, actor (if applicable), inputs, outputs, and precision level. |
| **NF4** | **Testability** | Conversion logic SHALL be implemented in an isolated, independently testable module. Known kg inputs with expected lbs outputs at each precision level SHALL be verifiable via automated unit tests. |
| **NF5** | **Configuration-based logic** | The conversion factor SHALL be stored as a named constant in a single configuration location — not hard-coded across multiple components. Changing it in one place SHALL propagate everywhere. |
| **NF6** | **Web-based** | The application SHALL run in a standard web browser without requiring any local installation by the end user. |
| **NF7** | **Proof-of-Concept scope** | The application does not need to authenticate users, persist data between sessions, or integrate with production systems. It is an isolated demonstration environment. |

---

## 7. Seed Data

### Customer

| Field | Value |
|-------|-------|
| Customer Name | Northern Protein Inc. |
| Country | Canada |
| Currency | CAD |
| Unit of Measure (Inbound) | Kilograms (kg) |

### Item Catalog

The following items SHALL be pre-loaded into the application. Conversion values shown for reference at full precision.

| Item # | Description | Unit Weight (kg) | Unit Weight (lbs — Full Precision) |
|--------|-------------|-----------------|--------------------------------------|
| 80137 | Pork Shoulder Blade, Bone-In | 12.50 | 27.5577827731 |
| 80245 | Pork Loin, Centre Cut, Bone-In | 8.75 | 19.2904479412 |
| 80312 | Pork Belly, Skin-On | 5.00 | 11.0231131093 |
| 80488 | Ground Pork, Extra Lean (90/10) | 20.00 | 44.0924524370 |
| 80521 | Pork Back Ribs, Full Rack | 3.25 | 7.1650236011 |
| 80634 | Pork Tenderloin, Trimmed | 1.80 | 3.9683207193 |

> **Conversion factor used:** 1 kg = 2.20462262185 lbs (exact, no intermediate rounding)

---

## 8. Out of Scope

- **Production system integration** — no connection to OMS, ERP, or any live production system
- **System rewrites** — existing internal systems are not modified
- **Data migration** — no existing order or item data is migrated
- **Master data changes** — item master records in production systems are not changed
- **User authentication / authorization** — the PoC does not require login or role-based access
- **Multi-currency handling** — no FX conversion; pricing in this PoC is unit-weight only
- **Round-trip conversion (lbs → kg)** — only kg → lbs is in scope
- **EDI transmission / trading-partner connectivity** — files are generated and downloaded; actual EDI network transmission is out of scope
- **Production rollout / change management** — this is a PoC only; production deployment planning is a separate engagement

---

## 9. Success Criteria

| # | Criterion | Measurable Outcome |
|---|-----------|-------------------|
| SC-1 | Conversion accuracy | Given item 80137 (12.50 kg) at full precision, the displayed lbs value is **27.5577827731** — matches expected hand calculation |
| SC-2 | Precision switching | Switching from Full → 4 decimal places updates all on-screen values to 4dp without re-entry; value for 80137 becomes **27.5578** |
| SC-3 | Export consistency | An exported Excel file for any order matches on-screen values exactly at the same precision; no discrepancies between display and export |
| SC-4 | EDI 855 validity | Generated EDI 855 file passes structural validation (correct ISA/GS/ST envelope, segment counts, delimiters) and contains both lbs and kg quantity fields |
| SC-5 | EDI 810 validity | Generated EDI 810 file passes structural validation and references the correct order with both units present |
| SC-6 | Double-conversion prevention | Re-applying conversion to an already-converted lbs value is blocked and logged as an error |
| SC-7 | Repeatability | Running the same order with the same precision setting 10 consecutive times produces identical output files |
| SC-8 | Validation | Entering 0 or a negative weight is rejected with a visible error message; no conversion is attempted |

---

## 10. Open Questions

| # | Question | Owner | Priority |
|---|----------|-------|----------|
| OQ-1 | **Technology stack** — Is there a preferred frontend framework (React, Vue, plain HTML) and backend language (.NET, Node.js) for this PoC? | Architect / Stakeholder | High |
| OQ-2 | **EDI precision convention** — X12 numeric fields have defined field-length limits. At full precision (11 decimal places), some EDI segments may exceed standard field widths. Should full precision in EDI be capped at the longest field the segment supports, or is a hard cap of 6dp acceptable for EDI only? | EDI Coordinator / Stakeholder | High |
| OQ-3 | **Pricing data** — The EDI 810 (Invoice) requires a unit price. Should the seed data include placeholder pricing, or will the CSR enter a price during order entry? | Stakeholder | Medium |
| OQ-4 | **Session persistence** — If the user refreshes the browser mid-order, should the order be preserved (e.g., localStorage) or is a fresh start acceptable for the PoC? | Stakeholder | Low |
| OQ-5 | **Export branding** — Should exported documents (Excel, Word, PDF) include a company logo or header, or are plain formatted documents sufficient for the PoC? | Stakeholder | Low |
| OQ-6 | **Logging sink** — For the PoC, is browser console / in-memory logging sufficient, or should conversion and EDI events be written to a persistent log file or database? | IT / QA Reviewer | Medium |
