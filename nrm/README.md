# Natural Resource Management – Digital Intake

## Overview

A Week 3 AID Bootcamp prototype application for digitizing manual Natural Resource Management form processes.

**Goal:** Replace manual intake forms with a simple, consistent digital workflow that captures required data, validates input, and generates standardized outputs.

**What's included:**
- Home screen with quick-start actions
- New submission workflow (data entry → review → standardized output)
- Submission history with search and filter
- Draft/submitted status tracking
- Demo-only role-based authorization simulation
- Demo-only integration simulation with latency and success/failure modes
- Local storage persistence
- Form validation and error messaging

**What's out of scope:**
- Real authentication and user management
- Approval workflows
- Real external system integrations
- Print/export to file formats

## Running the App

Since this is plain HTML, CSS, and vanilla JavaScript, there's no build step or dependencies needed.

### Option 1: Open directly in your browser
Simply open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).

### Option 2: Use a simple local server
If you have Python installed:
```bash
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your browser.

If you have Node.js installed:
```bash
npx http-server
```

## Features

- **Multi-screen navigation** — home, new submission, review, output, history
- **Form validation** — required fields, date logic, numeric validation
- **Data model** — 14 representative fields including facility, reporting period, resource type, quantity, and notes
- **Persistent storage** — submissions saved to browser local storage
- **Search and filter** — find past submissions by facility, resource type, or date
- **Standardized output** — consistent formatted display of submitted data
- **Draft management** — save drafts and return later to edit
- **Authorization simulation** — switch between Viewer, Contributor, and Admin roles
- **Integration simulation** — submit, generate output, and send distribution with loading states and randomized outcomes

## File Structure

```
index.html                    ← All code in one file (HTML + CSS + JavaScript)
services/integrations.js      ← Demo integration service layer
services/demoData.js          ← Seed data for first-time load (4 sample submissions)
README.md                     ← This file
```

## Demo Data

On first load, the app displays **4 sample submissions** to showcase the workflows:
- **Guymon – March Water Usage** (Submitted, Water resource)
- **STF – Q1 Energy Consumption** (Submitted, Energy resource)
- **Daily's – April Fuel (Draft)** (Draft, Fuel resource)
- **Guymon – April Waste Disposal** (Submitted, Waste resource)

These records demonstrate draft/submitted status, search/filter, history viewing, and output generation. Once you save your own submission, demo data is replaced in localStorage by your real data (but can be reloaded by clearing browser storage).

## Data Model

Each submission captures:
- `submissionId` — auto-generated unique ID
- `submissionName` — user-entered label for finding later
- `submittedBy` — person submitting (optional)
- `submissionDate` — defaults to today
- `facilityLocation` — where the data applies (required)
- `reportingPeriodStart`, `reportingPeriodEnd` — date range (required)
- `resourceType` — Water, Energy, Fuel, Waste, or Other (required)
- `quantity` — numeric value (required)
- `unitOfMeasure` — Gallons, Liters, kWh, MMBtu, Tons, or Other (required)
- `dataSource` — Meter Reading, Invoice, System Extract, Estimate, or Other (optional)
- `commentsNotes` — free-text context (optional)
- `status` — Draft or Submitted
- `lastUpdated` — timestamp of last change

## Development Notes

All code (HTML structure, CSS styling, and JavaScript logic) is in `index.html` for simplicity and portability. To modify:

1. **Change field labels or helper text** — search for the specific text in the HTML
2. **Add/remove form fields** — edit the form sections and update the JavaScript data model
3. **Change styling** — modify the `<style>` block
4. **Add new features** — add methods to the `app` object in the `<script>` section

No build tools or dependencies are required.

## Authorization Simulation (Demo Feature)

The app includes a demo-only role-based authorization system to showcase P2P-style permission enforcement. Use the **Active Role** dropdown in the header to switch between:

- **Viewer**: Can view Submission History and Standardized Output only. Cannot save, edit, or submit.
- **Contributor**: Can save drafts, submit records, generate output, and send distribution. Cannot access Settings.
- **Admin**: Can do everything above, plus access the Settings page (placeholder for future Entra ID / OneLogin configuration).

When a role lacks permission, buttons are disabled and an error toast appears: "You don't have permission to perform this action."

## Integration Simulation (Demo Feature)

The app includes simulated P2P integrations for submit, output generation, and distribution. Use the **Integration Mode** dropdown in the header to:

- **Random**: 65% success rate (randomized on each action)
- **Always Success**: All integrations succeed
- **Always Failure**: All integrations fail

When you submit a record or send distribution:
1. A spinner loading panel appears
2. After ~1.2 seconds, the simulated service responds
3. Success: record is saved and output is displayed; distribution shows "Sent successfully (simulated) to [destination] at [timestamp]"
4. Failure: an error toast appears with the failure reason

This demonstrates latency UI patterns and error handling without real backend connectivity.
