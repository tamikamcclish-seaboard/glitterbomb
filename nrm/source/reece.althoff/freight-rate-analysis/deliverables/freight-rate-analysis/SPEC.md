# Freight Rate Analysis

> **Status:** Amended
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-13
> **Approved by:** Reece Althoff on 2026-04-13
> **Amended:** 2026-04-15 — Added EIA Diesel Price Trend Chart requirements (F-H7–F-H9) to Home Page; Journey 0 updated to reflect three-panel layout

---

## Overview

Freight Rate Analysis is an internal web application that enables Seaboard Foods operations and sales staff to obtain on-demand estimated absorbed freight rates for customer shipments. It replaces a legacy process in which an analyst ran a monthly Python script on a local machine, pushed pre-computed results to a database, and a web UI displayed those static rates. The new system runs on Microsoft Fabric and calculates rates dynamically from live Fabric data at request time — eliminating the monthly batch lag and enabling real-time what-if scenario modeling. A dedicated admin interface allows authorized users to manage model configuration settings and trigger model recalculation runs. The application opens to a Home Page dashboard featuring an interactive TL rate history chart (with selectable rolling average windows) and a tools navigation panel, giving users immediate market context before they perform a rate lookup.

---

## Domain & Capability

| Level | Classification |
|-------|----------------|
| **Level 1 — Domain** | Supply Chain Management |
| **Level 2 — Capability** | Freight & Transportation |
| **Level 3 — Sub-Capability** | Freight Rate Management |

---

## Users & Personas

### Standard User — Operations Staff
- **Goal:** Look up estimated freight rates for shipment planning and cost allocation
- **Context:** Uses per-origin rates during daily operational decisions
- **Access:** Entra ID SSO, standard role

### Standard User — Sales Staff
- **Goal:** Look up estimated freight rates to support customer pricing and quoting
- **Context:** Needs per-origin rate breakdowns (LH, FSC, ACC, SOC, M) to set competitive customer prices
- **Access:** Entra ID SSO, standard role

### Admin User
- **Goal:** Manage model configuration settings, trigger model recalculation runs, and review run history
- **Context:** Small subset of staff; role membership controlled via an Entra ID group
- **Access:** Entra ID SSO, admin role

---

## User Journeys

### Journey 0 — Home Page & Tool Navigation

**Persona:** Standard User (Operations or Sales)
**Trigger:** User has authenticated via Entra ID and lands on the application

1. User is presented with the **Home Page** containing three panels:
   - **TL Rate History Chart** — an interactive time-series chart showing historical truckload rates as a rolling average
   - **Diesel Price Trend Chart** — an interactive line chart showing weekly national average retail diesel prices for the trailing 12 months, sourced from the EIA API
   - **Tools Panel** — a list of available tools in the application
2. User selects a rolling average window from the chart controls: **Daily**, **7 Day**, **30 Day**, or **180 Day**; the chart updates dynamically to reflect the selected aggregation — no page reload
3. User clicks **Ad-Hoc Rate Lookup** in the Tools Panel and is navigated to the rate lookup screen
4. *(Phase 2 — disabled)* Batch Rating tool is visible in the Tools Panel but marked as Coming Soon and is not clickable

**Success:** User can orient themselves to the app, explore rate trends, and navigate to tools from a single landing screen.

---

### Journey 1 — Standard Rate Lookup

1. User navigates to the application URL
2. User authenticates via Entra ID SSO; unauthenticated users are redirected to the Microsoft sign-in page
3. User enters a **Customer Number** in the customer input field and presses Tab (or clicks out of the field)
4. Application queries Fabric and displays:
   - Customer info summary (name, location, account attributes)
   - Customer shipment history summary (average load weight, total accessorial charges, data window used)
4a. The app displays a **Weight History Bar Chart** showing the customer's average weight over 30, 90, 180, and 365-day windows, and a **Download Shipment History** button for audit purposes.
5. Application displays the **Rate Card Table** — three rows, one per plant/DC origin — with columns: Origin | LH | FSC | ACC | SOC | M | Total Rate | Lane Level Used
6. The **Latest Average Weight** field is pre-populated from the customer's computed average load weight
7. *(Optional)* User modifies **Latest Average Weight** to run a what-if scenario; M, SOC, and Total Rate recalculate dynamically across all three rows without a page reload
8. User reviews the per-origin rates and component breakdown

### Journey 2 — Admin: Model Settings Management

1. Admin authenticates via Entra ID SSO; admin role required (non-admin users do not see this section)
2. Admin navigates to the **Model Settings** page
3. Admin views current values for all configurable model settings
4. Admin edits one or more settings and saves
5. Application persists the updated values to Fabric; changes take effect on the next rate calculation

### Journey 3 — Admin: On-Demand Model Run

1. Admin navigates to the **Model Run** page
2. Admin views model run history (run date/time, triggered by, status, duration)
3. Admin clicks **Run Model Now** to trigger an on-demand recalculation
4. Application submits the run request; UI reflects queued or running status
5. Upon completion the new run appears in history with final status and timestamp

---

### Journey 4 — Admin: User Management

**Persona:** Admin User
**Trigger:** Admin needs to grant or revoke admin access for another staff member

1. Admin navigates to the **Admin User Management** page
2. Admin views the current list of admin users (display name and UPN), sourced from the Entra ID admin security group via Microsoft Graph API
3. To **add** an admin: Admin enters a display name or UPN in the search field; the app queries Microsoft Graph for matching Entra ID users; Admin selects the desired user and confirms; the user is added to the Entra ID admin security group
4. To **remove** an admin: Admin clicks Remove next to any current admin; a confirmation dialog is displayed; upon confirmation, the user is removed from the Entra ID admin security group
5. Protections: An admin cannot remove themselves. An admin cannot remove the last remaining admin member.

**Success:** Admin can grant and revoke admin access entirely within the app without involving IT.

---

### Journey 5 — Admin: Lumper Customer Management

**Persona:** Admin User
**Trigger:** A customer is identified as receiving lumper (LUM) charges that must be reflected in the ACC rate calculation

1. Admin navigates to the **Lumper Customer Management** page
2. Admin views the current list of LUM-impacted customers (customer number, name, and level — Ship-To or Parent)
3. To **add** a customer: Admin enters a Customer Number and selects the level (Ship-To or Parent); the app validates the customer number against Fabric and saves the entry
4. To **remove** a customer: Admin clicks Remove next to the customer; a confirmation dialog is displayed; upon confirmation, the customer is removed from the LUM list
5. Changes take effect on the next rate calculation request

**Success:** Admin can control which customers have lumper charges factored into their ACC rate without requiring a code change or data pipeline update.

---


## Functional Requirements

### Authentication & Authorization

**F1** — The application SHALL authenticate all users via Entra ID (Azure Active Directory) SSO before granting access to any page or data endpoint.

**F2** — The application SHALL enforce role-based access using two roles—**standard** and **admin**—mapped to Entra ID security groups.

**F3** — Users without the admin role SHALL be denied access to the Model Settings and Model Run pages; the application SHALL return a 403 response or redirect, with no admin UI elements visible to standard users.

**F4** — Unauthenticated requests to any application route SHALL redirect to the Entra ID login page.

---

### Customer Lookup

**F5** — On tab-out (blur) from the Customer Number input field, the application SHALL query Fabric for the customer's profile and display a customer info summary including: customer name, location, and account attributes.

**F6** — On the same tab-out event, the application SHALL query Fabric for the customer's shipment history and display: average load weight, total accessorial charges, and the data window applied.

**F7** — If the entered Customer Number does not match any customer record, the application SHALL display an informative message and SHALL NOT render a rate card.

**F8** — The **Latest Average Weight** field SHALL be pre-populated with the customer's computed average load weight returned from the Fabric query.

**F8a** — The Ad-Hoc Rate Lookup screen SHALL display a **Weight History Bar Chart** alongside the customer history summary. The chart SHALL show the customer's average shipment weight aggregated over four time windows: **30 Days**, **90 Days**, **180 Days**, and **365 Days**. Each window is a separate bar. This chart allows users to identify weight trends over time.

**F8b** — The Weight History Bar Chart SHALL be rendered as an interactive client-side chart (using D3.js or equivalent) and SHALL update when a new customer is loaded.

**F8c** — The Ad-Hoc Rate Lookup screen SHALL display a **Download Shipment History** button adjacent to the Weight History Bar Chart. Clicking it SHALL export a CSV file containing the customer's individual shipment records with the following columns: `ShipmentNumber`, `Date`, `Origin`, `Weight`, `Rate`. This export serves as an audit trail when the model's rate estimate is challenged.

---

### Home Page

**F-H1** — The application SHALL display a Home Page as the default landing screen after authentication, containing a TL Rate History Chart and a Tools Panel.

**F-H2** — The TL Rate History Chart SHALL be rendered as an interactive client-side chart (using D3.js or an equivalent library) showing historical truckload linehaul rates over time as a rolling average.

**F-H3** — The chart SHALL provide a toggle or tab control allowing the user to select the rolling average window: **Daily**, **7 Day**, **30 Day**, or **180 Day**. Selecting a window SHALL update the chart dynamically without a full page reload.

**F-H4** — Chart data SHALL be sourced from the same Fabric lane rate history used by the rate calculation engine; the chart reflects aggregate rates across all lanes and origins, not customer-specific rates.

**F-H5** — The Tools Panel SHALL display a list of application tools in the following order:
1. **Ad-Hoc Rate Lookup** — active and clickable; navigates to the rate lookup screen
2. **Batch Rating** — visible but disabled, labeled "Coming Soon (Phase 2)"; not clickable in Phase 1

**F-H6** — The Home Page chart and tools panel SHALL be accessible to all authenticated users (standard and admin roles).

**F-H7** — The Home Page SHALL display a **Diesel Price Trend Chart** panel showing weekly national average retail diesel prices for the trailing 12 months.

**F-H8** — Chart data SHALL be sourced from the U.S. Energy Information Administration (EIA) API:
- **Endpoint:** `https://api.eia.gov/v2/petroleum/pri/gnd/data/`
- **Parameters:** `frequency=weekly`, `data[0]=value`, `facets[product][]=EPD2D`, `facets[duoarea][]=NUS` (national average), `start={today minus 12 months}`, `sort[0][column]=period`, `sort[0][direction]=asc`
- **Authentication:** EIA API key stored as a backend environment variable (`EIA_API_KEY`) — never hardcoded in source code
- The backend SHALL proxy this request to EIA and return the time-series data to the frontend; the API key SHALL NOT be exposed to the browser
- For PoC development the key may be stored in `appsettings.json` (not committed) or environment variables; Key Vault integration is deferred to post-PoC

**F-H9** — The Diesel Price Trend Chart SHALL be rendered as an interactive client-side line chart (using D3.js or equivalent) with the following characteristics:
- X-axis: date (weekly periods)
- Y-axis: price in USD per gallon
- Tooltip on hover showing exact date and price
- Chart title: "National Diesel Price ($/gal)"
- The chart SHALL be accessible to all authenticated users (standard and admin roles)

---

### Origins

**F-O1** — The application SHALL support exactly three plant/DC origin locations:

| Origin ID | City | State |
|-----------|------|-------|
| 360 | Guymon | OK |
| 960 | Saint Joseph | MO |
| 440 | Sioux City | IA |

**F-O2** — Each origin SHALL be identified in the Rate Card Table by its Origin ID and City/State label.

**F-O3** — FSC and LH calculations for each row SHALL use the plant-to-customer miles specific to that origin.

---

### Rate Display

**F9** — The application SHALL display a Rate Card Table with exactly three rows — one per plant/DC origin — each containing the columns: Origin, LH ($/CWT), FSC ($/CWT), ACC ($/CWT), SOC ($/CWT), M, Total Rate ($/CWT), Lane Level Used.

**F10** — Total Rate per row SHALL be calculated using:

```
Total Rate = (LH × (M + 1)) + FSC + ACC + SOC
```

All component values (LH, FSC, ACC, SOC) are calculated as per-pound rates internally and displayed as **$/CWT (per hundredweight = per 100 lbs)** in the UI. Display value = calculated $/lb × 100.

---

### LH — Linehaul Rate

**F11** — Lane RPM SHALL be calculated as:

```
Lane RPM = (Σ Total Linehaul Cost / Σ Total Miles in Lane) × (1 + Market Adjustment Factor)
```

Where Market Adjustment Factor is the configured model setting (default: 0.167).

**F12** — TL Rate SHALL be calculated as:

```
TL Rate = Lane RPM × Plant-to-Customer Miles
```

Where Plant-to-Customer Miles is the mileage for the origin being calculated.

**F13** — LH SHALL be calculated internally as a per-pound rate and displayed in the UI as $/CWT (multiply by 100):

```
LH = TL Rate / Full TL Weight Minimum
```

Where Full TL Weight Minimum defaults to 38,500 lbs for standard origins and 41,000 lbs for the FP plant origin.

**F14** — The application SHALL apply the following lane level fallback hierarchy when determining the lane for LH, descending to the next level if the qualifying load count at the current level is less than Minimum Load Count (default: 3):

| Priority | Lane Level |
|----------|-----------|
| 1 | Z3 → Z3 (preferred) |
| 2 | Z3 → Z2 |
| 3 | Z3 → State |
| 4 | Z3 → Region |

**F15** — Loads included in lane RPM calculations SHALL be filtered to meet all three conditions:
- Ship date falls within the configured Lane Data Window (default: rolling 3 months from the latest available ship date)
- Load weight ≥ Minimum Weight for TL Aggregation (default: 30,000 lbs)
- Linehaul cost is within the configured Std Dev Limit – Default (default: 2.5σ) of the lane average

**F16** — The Rate Card Table SHALL display, in the Lane Level Used column for each origin row, which lane level was applied (Z3–Z3, Z3–Z2, Z3–State, or Z3–Region).

---

### FSC — Fuel Surcharge

**F17** — FSC SHALL be calculated internally as a per-pound rate and displayed in the UI as $/CWT (multiply by 100):

```
FSC = (FSC Rate × Plant-to-Customer Miles) / Full TL Weight Minimum
```

Where FSC Rate is the configured model setting (default: $0.479/mile), miles are origin-specific, and Full TL Weight Minimum is the same per-origin value used for LH.

---

### M — LTL Multiplier

**F18** — The LTL Multiplier (M) SHALL be determined by a lookup on the Latest Average Weight using the following table (lower bound inclusive, upper bound exclusive):

| Weight Range (lbs) | M |
|--------------------|-------|
| 0 – < 5,000 | 1.00 |
| 5,000 – < 7,500 | 0.80 |
| 7,500 – < 10,000 | 0.60 |
| 10,000 – < 15,000 | 0.40 |
| 15,000 – < 20,000 | 0.30 |
| 20,000 – < 25,000 | 0.25 |
| 25,000 – < 30,000 | 0.15 |
| 30,000 – < 35,000 | 0.10 |
| 35,000 – < 38,500 | 0.05 |
| ≥ 38,500 | 0.00 |

---

### ACC — Accessorial Rate

**F19** — ACC SHALL be calculated internally as a per-pound rate and displayed in the UI as $/CWT (multiply by 100):

```
ACC = Σ(Customer Accessorial Charges) / Σ(Customer Weight Shipped)
```

Using the customer's data within the best qualifying Customer History Interval (see F22).

**F20** — ACC SHALL include the following accessorial charge types: Detention, Unloading, and Lumper (LUM). LUM charges follow special customer-level allocation rules — see F-LUM1 through F-LUM5.

**F21** — ACC SHALL EXCLUDE the following charge types: Fuel, Plant Layover, Stop-off.

**F22** — The application SHALL select the most recent interval from the configured Customer History Intervals (default: 13, 26, 39, 52 weeks, or All) that contains qualifying data. Data SHALL be filtered to loads within the configured Customer Data Window (default: rolling 13 months) and within the configured Std Dev Limit – Customer History (default: 1.0σ).

---

### LUM — Lumper Accessorial Allocation

**F-LUM1** — LUM (Lumper) charges SHALL be sourced from the Silver layer in Fabric, identified by charge code "LUM", from the same accessorial charge table as Detention and Unloading charges.

**F-LUM2** — LUM charges SHALL be treated as customer-level charges regardless of which individual shipment they are recorded against in the source data. All LUM charges for a customer within the applicable Customer History Interval SHALL be aggregated at the customer level before the rate is calculated.

**F-LUM3** — Each LUM-impacted customer recorded in the admin-managed LUM customer list SHALL be designated as either **Ship-To level** or **Parent level**:
- **Ship-To level**: LUM rate = total LUM charges for that ship-to customer / total weight shipped by that ship-to customer (within the applicable Customer History Interval)
- **Parent level**: LUM rate = total LUM charges recorded under the parent customer / total weight shipped across all ship-to customers under that parent (within the applicable Customer History Interval). This single rate applies equally to every ship-to customer under that parent.

**F-LUM4** — The parent-to-ship-to customer hierarchy SHALL be sourced from the Silver layer in Fabric. The application SHALL NOT maintain this hierarchy independently.

**F-LUM5** — Customers not present in the admin-managed LUM customer list SHALL have a LUM contribution of $0.00 in their ACC calculation. LUM is additive to Detention and Unloading; the full formula is: `ACC = Σ(Detention + Unloading + LUM charges) / Σ(Customer Weight Shipped)`.

---

### Admin — Lumper Customer Management

**F41** — The application SHALL provide an **Admin: Lumper Customer Management** page accessible only to users with the admin role. Non-admin requests to this page or its data endpoints SHALL return HTTP 403.

**F42** — The Lumper Customer Management page SHALL display the current list of LUM-impacted customers with the following columns: Customer Number, Customer Name (resolved from Fabric), Level (Ship-To / Parent).

**F43** — Admin SHALL be able to add a customer to the LUM list by entering a Customer Number and selecting the allocation level (Ship-To or Parent). The application SHALL validate that the Customer Number exists in Fabric before saving. A confirmation toast SHALL be displayed upon success.

**F44** — Admin SHALL be able to remove a customer from the LUM list. A confirmation dialog SHALL be displayed before removal is executed. A success toast SHALL be displayed upon removal.

**F45** — Changes to the LUM customer list SHALL take effect on the next rate calculation request. They SHALL NOT retroactively alter previously completed model run results.

---


### SOC — Stop Off Charge

**F23** — SOC SHALL be calculated internally as a per-pound rate and displayed in the UI as $/CWT (multiply by 100):

```
SOC = Flat Fee / Latest Average Weight
```

Where Flat Fee is determined by a lookup on the Latest Average Weight using the following table (lower bound inclusive, upper bound exclusive):

| Weight Range (lbs) | Flat Fee |
|--------------------|----------|
| 0 – < 5,000 | $88.50 |
| 5,000 – < 7,500 | $95.50 |
| 7,500 – < 10,000 | $90.25 |
| 10,000 – < 15,000 | $86.75 |
| 15,000 – < 20,000 | $68.00 |
| 20,000 – < 25,000 | $51.00 |
| 25,000 – < 30,000 | $42.50 |
| 30,000 – < 35,000 | $25.50 |
| 35,000 – < 38,500 | $8.50 |
| ≥ 38,500 | $0.00 |

---

### What-If Recalculation

**F24** — When the user modifies the **Latest Average Weight** field, the application SHALL dynamically recalculate M, SOC, and Total Rate for all three origin rows without a full page reload.

**F25** — The recalculated values SHALL be rendered in the Rate Card Table within 2 seconds of the user modifying the Latest Average Weight value.

---

### Admin — Model Settings

**F26** — The admin Model Settings page SHALL display and allow admin users to edit the following settings:

| Setting | Default |
|---------|---------|
| FSC Rate ($/mile) | 0.479 |
| TL Rate Market Adjustment Factor | 0.167 |
| Full TL Weight Minimum – Standard (lbs) | 38,500 |
| Full TL Weight Minimum – FP Plant (lbs) | 41,000 |
| Minimum Weight for TL Aggregation (lbs) | 30,000 |
| Std Dev Limit – Default (σ) | 2.50 |
| Std Dev Limit – Customer History (σ) | 1.00 |
| Minimum Load Count | 3 |
| Data Included After Date – Lanes | Rolling 3 months from latest ship date |
| Data Included After Date – Customer | Rolling 13 months |
| Customer History Intervals (weeks) | 13, 26, 39, 52, All |

**F27** — Saving model settings SHALL persist the updated values to Fabric; the updated settings SHALL take effect on the next rate calculation request.

**F28** — The Model Settings form and its data endpoints SHALL return HTTP 403 for any request from a non-admin user.

---

### Admin — Model Run

**F29** — The admin Model Run page SHALL provide a **Run Model Now** button that submits an on-demand model recalculation request.

**F30** — A model run SHALL recalculate all lane rates and customer aggregations from current Fabric source data and persist results back to Fabric.

**F31** — The Model Run page SHALL display a run history table with columns: Run Date/Time, Triggered By (user display name or "Scheduled"), Status (Queued / Running / Complete / Failed), Duration.

**F32a** — The Model Run page SHALL provide a **Schedule Configuration** panel allowing admin users to define the automated run schedule using a CRON expression (e.g., `5 4 * * sun` to run at 4:05 AM every Sunday). The schedule SHALL always execute in **US Central Time (America/Chicago)**. The UI SHALL display a human-readable interpretation of the CRON expression alongside the input (e.g., "Every Sunday at 4:05 AM CT") and SHALL validate that the expression is a valid 5-field CRON string before saving.

**F32b** — The Schedule Configuration panel SHALL include an **Auto-Run Enabled** toggle (on/off). When disabled, the scheduled trigger SHALL be suspended and no automatic runs will execute regardless of the CRON expression. The current state (enabled/disabled) SHALL be persisted and displayed on the Model Run page. This allows administrators to switch to manual-only mode for business or operational needs.

**F33** — The Model Run data endpoint SHALL return HTTP 403 for any request from a non-admin user.

**F34** — Following a completed model run, the admin Model Run page SHALL provide a **Download Results** button that exports the model run output as a CSV file with exactly three columns: `CustomerNumber`, `OriginLocationID`, `Rate`. The CSV SHALL contain one row per customer-origin combination computed in that run. **Primary intent:** This CSV is the upload mechanism for loading computed freight rates into the ERP system; it represents the authoritative, point-in-time rate snapshot for all customer-origin combinations produced by that run.

---

### Admin — User Management

**F35** — The application SHALL provide an **Admin User Management** page accessible only to users with the admin role. Non-admin requests to this page or its data endpoints SHALL return HTTP 403.

**F36** — The Admin User Management page SHALL display the current membership of the Entra ID admin security group, sourced in real time from the Microsoft Graph API. Each entry SHALL show the user's display name and UPN.

**F37** — The Admin User Management page SHALL provide a search field allowing the admin to find any Entra ID user by display name or UPN. The app SHALL query Microsoft Graph and return matching users within the organization.

**F38** — The admin SHALL be able to select a user from search results and add them to the Entra ID admin security group via the Microsoft Graph API. A confirmation toast SHALL be displayed upon success.

**F39** — The admin SHALL be able to remove any member from the Entra ID admin security group via the Microsoft Graph API. A confirmation dialog SHALL be displayed before the removal is executed.

**F40** — The application SHALL enforce the following removal protections:
- An admin CANNOT remove themselves; the Remove action SHALL be hidden or disabled for the currently authenticated user's own row
- An admin CANNOT remove the last remaining member of the admin group; the application SHALL display an informative error if removal would leave the group empty

---


## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NF1** | All user authentication MUST use Entra ID SSO; local username/password authentication is prohibited |
| **NF2** | Role-based access control MUST be enforced using Entra ID security groups |
| **NF3** | The rate card MUST load within 2 seconds of tab-out from the Customer Number field under normal network and system load |
| **NF4** | The application MUST support at least 50 simultaneous users on the internal network without performance degradation |
| **NF5** | The application MUST be deployed to the existing Azure landing zone |
| **NF6** | The application MUST conform to WCAG 2.1 Level AA accessibility standards |
| **NF7** | The application MUST follow the Seaboard Foods design system (brand tokens, typography, and component patterns) |
| **NF8** | All Fabric data access MUST use a service principal or managed identity; no hard-coded credentials anywhere in the codebase or configuration |
| **NF9** | All API endpoints MUST validate and sanitize inputs at the service boundary; unvalidated input SHALL NOT reach business logic or data access layers |
| **NF10** | The application is internal-only; public internet exposure is not required and MUST NOT be enabled |
| **NF11** | The backend service principal MUST hold Microsoft Graph API application permissions (`GroupMember.ReadWrite.All` or `Group.ReadWrite.All`) sufficient to read and write membership of the Entra ID admin security group. The group Object ID SHALL be stored in application configuration (Key Vault); it SHALL NOT be hardcoded. |

---

## Seed Data

The three fixed origin locations are: **360 – Guymon, OK**, **960 – Saint Joseph, MO**, and **440 – Sioux City, IA**. All seed data lane records and rate results must reference one of these three Origin IDs.

Test and demo data is required for development and UAT if production Fabric data is not yet available. Seed data MUST include: customer profile records, lane history records (with linehaul cost, miles, ship date, and weight), and customer accessorial charge records. The following scenarios MUST be covered:

| Scenario | Description |
|----------|-------------|
| FTL Customer | Average load weight ≥ 38,500 lbs; expected M = 0.00, SOC = $0.00 |
| LTL Customer — Low Weight | Average load weight < 5,000 lbs; expected M = 1.00 |
| LTL Customer — Mid Weight | Average load weight in the 10,000–14,999 lbs band; expected M = 0.40 |
| LTL Customer — Upper Band | Average load weight in the 25,000–29,999 lbs band; expected M = 0.15 |
| Accessorial Customer | Customer with detention and unloading charges in history; ACC > 0 |
| No History Customer | Customer number that exists in the system but has no shipment history; produces a no-data message |
| Lane Fallback Customer | Customer whose Z3→Z3 lane has fewer than Minimum Load Count loads, triggering fallback to Z3→Z2, Z3→State, or Z3→Region |
| LUM Ship-To Customer | Ship-to customer on the LUM list (Ship-To level); has recorded LUM charges in history; ACC > 0 and includes a non-zero LUM contribution |
| LUM Parent Customer | Parent customer on the LUM list (Parent level) with 2+ ship-to customers; LUM charges aggregated at parent level and spread across all ship-tos by total weight; each ship-to ACC reflects the shared LUM rate |

**Initial Admin User:**
The following user SHALL be bootstrapped as the initial admin role member in the Entra ID admin security group at first deployment:

| Display Name | UPN |
|---|---|
| Reece Althoff | reece.althoff@seaboardfoods.com |

---

## Out of Scope

- ERP integration or pushing calculated rates to any downstream or upstream system (CSV export of model run results is in scope — see F34)
- Bid management, contract generation, or carrier negotiation workflows
- Actual carrier booking or dispatch functionality
- "Zoom out" data gap detail view (deferred by stakeholder)
- Multi-company or multi-plant-group support beyond the 3 fixed plant/DC origins
- Self-service provisioning of the standard role — all authenticated Entra ID users are considered standard users; standard role is not managed in-app

---

## Phase 2 — Planned Future Scope

The following features are explicitly out of scope for Phase 1 but are planned for a subsequent release:

| Feature | Description |
|---------|-------------|
| **Batch Rating Tool** | Allows users to download an Excel template, populate it with customer numbers and any overrides, upload the completed file, and receive a results Excel file for download. The output file contains one row per customer-origin combination with the full rate and component breakdown. |
| **Standard User Group Gating** | Optionally restrict application access to members of a designated Entra ID security group (e.g., *Freight Rate Analysis Users*), rather than all authenticated Seaboard Foods employees. Would require IT or admin-managed group membership and a middleware check against the group on login. Deferred from Phase 1 because the app is internal-only (NF10) and the data is not sensitive enough to warrant the onboarding overhead at launch. |

> Phase 2 work will require its own SPEC, PLAN, and TASKS artifacts before implementation begins.

---

## Success Criteria

| ID | Criterion |
|----|-----------|
| **SC1** | A standard user can enter a valid customer number and receive a fully populated 3-origin rate card within 2 seconds |
| **SC2** | Modifying Latest Average Weight updates M, SOC, and Total Rate on-screen without a full page reload |
| **SC3** | All seven seed data scenarios return rates that are independently verifiable against the documented formula |
| **SC4** | An admin can update model settings and the next rate lookup reflects the new configured values |
| **SC5** | An admin can trigger an on-demand model run and track its status through to completion in the run history table |
| **SC6** | A non-admin user attempting to access Model Settings or Model Run pages receives a 403 or redirect — no admin UI elements are visible |
| **SC7** | The application passes a WCAG 2.1 AA automated accessibility scan with zero critical violations |
| **SC8** | All Entra ID authentication flows — initial login, session expiry, and logout — complete correctly with no authentication bypass |
