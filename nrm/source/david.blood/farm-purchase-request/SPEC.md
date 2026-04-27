# SPEC ΓÇö Farm Purchase Request System

## Overview

A web-based purchase request system for Seaboard Foods farm managers to browse, search, and order items for delivery to their farms. The experience is modeled after consumer shopping sites ΓÇö category browsing, search, favorites, and a shopping cart ΓÇö but functions as an internal procurement tool where prices are not displayed and submitted requests are fulfilled by the procurement team. The system is self-contained for v1 with no ERP integration.

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 ΓÇö Domain** | Live |
| **Level 2 ΓÇö Capability** | Site Management |
| **Level 3 ΓÇö Sub-Capability** | Procurement |

## Users & Personas

| Persona | Role | Goals |
|---------|------|-------|
| **Farm Manager** | Browse catalog, add items to cart, submit purchase requests | Quickly find and order the supplies their farm needs without navigating complex procurement processes |
| **Procurement Staff** | Manage the item catalog (add, edit, remove items); receive and review submitted requests | Maintain an accurate catalog and fulfill incoming requests efficiently |

## User Journeys

### UJ-1 ΓÇö Browse & Search the Catalog (Farm Manager)

1. Farm Manager logs in and lands on the **Home / Shop** page.
2. Categories are displayed (Farm Supplies, Equipment & Parts, Feed & Nutrition, Chemicals & Treatments, PPE & Safety, Maintenance & Repair, Office Supplies).
3. Farm Manager browses a category or uses the **search bar** to find items.
4. Results display item name, image/icon, description, and category.

### UJ-2 ΓÇö Add Items to Cart & Submit Request (Farm Manager)

1. Farm Manager selects an item and specifies a **quantity**.
2. Item is added to the **shopping cart**.
3. Farm Manager can continue shopping or review the cart.
4. In the cart, Farm Manager can adjust quantities or remove items.
5. Farm Manager clicks **Submit Request**.
6. System confirms the request was submitted successfully.
7. Request is visible to Procurement Staff for fulfillment.

### UJ-3 ΓÇö Manage Item Catalog (Procurement Staff)

1. Procurement Staff logs in and navigates to the **Admin / Catalog Management** page.
2. Staff can **add a new item** ΓÇö providing name, description, category, and optional image URL.
3. Staff can **edit an existing item** ΓÇö update name, description, category, or image.
4. Staff can **deactivate an item** ΓÇö removes it from the browsable catalog without deleting historical data.
5. Changes are reflected immediately in the shopping experience.

### UJ-3 ΓÇö View Submitted Requests (Procurement Staff)

1. Procurement Staff navigates to the **Requests** page.
2. All submitted purchase requests are listed with submitter name, date, and item count.
3. Staff can expand a request to see line items and quantities.
4. Staff can mark a request as **Received** to acknowledge it.

## Functional Requirements

| ID | Requirement |
|----|-------------|
| FR-01 | The system shall display a browsable catalog organized by 7 categories: Farm Supplies, Equipment & Parts, Feed & Nutrition, Chemicals & Treatments, PPE & Safety, Maintenance & Repair, Office Supplies. |
| FR-02 | The system shall provide a search bar that filters items by name and description. |
| FR-03 | Farm Managers shall be able to add items to a shopping cart with a specified quantity. |
| FR-04 | Farm Managers shall be able to adjust quantities or remove items from the cart. |
| FR-05 | Farm Managers shall be able to submit a purchase request from the cart. |
| FR-06 | Procurement Staff shall be able to add, edit, and deactivate catalog items. |
| FR-07 | Procurement Staff shall be able to view all submitted purchase requests with line-item detail. |
| FR-08 | Procurement Staff shall be able to mark a request as "Received." |
| FR-09 | The system shall not display prices to any user. |
| FR-10 | Each catalog item shall have: name, description, category, and optional image URL. |
| FR-11 | Submitted requests shall capture: submitter identity, submission date/time, and line items (item + quantity). |

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | The application shall authenticate all users via Entra ID (Azure AD). |
| NFR-02 | Role-based access: Farm Manager role and Procurement Staff role, enforced at both UI and API level. |
| NFR-03 | The UI shall be responsive and usable on desktop and tablet browsers. |
| NFR-04 | Page load time shall be under 2 seconds on a standard connection. |
| NFR-05 | The catalog shall support up to 1,000 items and 15 concurrent users. |
| NFR-06 | The system shall meet WCAG 2.1 AA accessibility standards. |
| NFR-07 | All API endpoints shall validate input and return appropriate error responses. |

## Out of Scope

- **Pricing / cost tracking** ΓÇö Prices are not shown; budget management is handled outside this system.
- **Approval workflow** ΓÇö Requests go directly to procurement with no manager approval step.
- **ERP integration** ΓÇö No connection to JDE, SAP, or any external purchasing system in v1.
- **Delivery tracking** ΓÇö No delivery date, location, or status tracking.
- **Order history for Farm Managers** ΓÇö Submit only; no status tracking for requesters in v1.
- **Mobile-native app** ΓÇö Responsive web only; no iOS/Android app.
- **Notifications** ΓÇö No email or push notifications for submitted requests in v1.

## Success Criteria

| # | Criterion |
|---|-----------|
| SC-1 | A Farm Manager can browse categories, search for an item, add it to cart, and submit a purchase request in under 2 minutes. |
| SC-2 | A Procurement Staff member can add a new item to the catalog and see it appear in the shop. |
| SC-3 | A Procurement Staff member can view submitted requests and mark them as received. |
| SC-4 | All 7 item categories are browsable from the home page. |

## Open Questions

| # | Question | Status |
|---|----------|--------|
| OQ-1 | Should there be a bulk import for the initial catalog load from spreadsheets, or will items be entered manually? | Open |
| OQ-2 | Should farm identity be captured on the request (which farm is ordering), or is the Farm Manager's identity sufficient? | Open |
