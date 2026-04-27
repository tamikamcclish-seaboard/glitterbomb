# In-Transit Inventory Visibility — Solution Options

**Project:** In-Transit Inventory Visibility  
**Status:** Discovery Spike — Week 3  
**Created:** April 13, 2026  
**Purpose:** Capture conceptual solution approaches for evaluation. No decision has been made.

---

## Context

The ERP (OMS) has no in-transit inventory state. Inventory exists as "on-hand at origin" or "on-hand at destination" — there is no representation of "on the way." This creates three distinct failure modes:

| Scenario | Failure Mode |
|---|---|
| Plant → Plant | Inventory vanishes — gone from A, not at B, invisible in between |
| Plant → 3PL | Phantom inventory — ERP shows on-hand at 3PL immediately after billing, before truck arrives |
| 3PL → Plant / 3PL → 3PL | Inventory is unknowable — ERP may not know shipment occurred (especially non-EDI) |

All three approaches below assume the ERP (OMS) remains the system of record.

---

## Approach A: In-Transit Layer Inside the ERP

### Concept

Add an in-transit inventory status and holding location directly within OMS. When Carlisle billing fires, EDI 945 arrives, or a billing clerk enters a manual shipment — inventory moves to an "In-Transit" virtual location tied to the destination. Receipt events (Carlisle scan, EDI 944, manual confirmation) move it to on-hand at the destination.

### How It Works

- New virtual warehouse/location code per destination (e.g., `INTRANSIT-PLNTB`, `INTRANSIT-3PL-ACME`)
- Ship event = transfer from origin to in-transit location
- Receive event = transfer from in-transit location to destination
- Dashboard is built as a view/query against these in-transit locations
- Lane reference table stores expected transit days per origin→destination pair

### Pros

- Single source of truth — no data synchronization between systems
- Inventory position is always accurate in the ERP itself
- Leverages existing ERP transaction logic
- Planners see in-transit alongside on-hand in the same system

### Cons

- Requires ERP modification (schema changes, new transaction types, new UI)
- OMS/AS400 development has constraints — UI modernization is harder
- Risk of disrupting existing billing and inventory flows
- Dashboard UX limited by what the ERP can render

### Optimizes For

Accuracy, single source of truth, long-term correctness

---

## Approach B: Companion Visibility App (Read from ERP, Display Externally)

### Concept

Leave the ERP transaction flow mostly as-is. Build a lightweight external application that reads ship and receive events from OMS (and Carlisle/EDI feeds), infers in-transit status, and presents a purpose-built dashboard for planners. The app calculates and displays in-transit state based on events — it does not modify ERP inventory positions.

### How It Works

- App consumes: Carlisle ship/receive events, EDI 945/944 transactions, and manual entries (entered in the app or in ERP and synced)
- Logic: if ship event exists and no matching receive event → status = In-Transit
- Lane reference table and transit time estimation built into the app
- Dashboard purpose-built for planners with modern UI, filtering, alerts
- ERP inventory positions remain unchanged (phantom inventory problem still exists in ERP, but planners have a separate truthful view)

### Pros

- No ERP modification — lower risk to existing operations
- Modern UI, faster to build and iterate
- Can add features (alerts, aging flags, transit time heatmaps) without ERP change requests
- Can be delivered faster as a v1

### Cons

- **Does not fix the phantom inventory problem** — ERP still shows on-hand at 3PL before receipt. Planners must use the app to know the truth, but other systems/reports still see phantom data.
- Two places to look — planners must trust the app over the ERP when they conflict
- Requires keeping the app in sync with ERP events — if sync breaks, visibility is wrong
- Manual entry may need to happen in both places (or app becomes the entry point and feeds ERP)

### Optimizes For

Speed to value, low risk, planner experience

---

## Approach C: Hybrid — ERP In-Transit State + External Dashboard

### Concept

Make the minimum necessary changes in OMS to create a true in-transit inventory state (fix the data model), but build the planner-facing dashboard as an external app that reads from OMS. The ERP holds the truth; the app provides the experience.

### How It Works

- ERP gets: in-transit location codes, modified billing flow so Plant→3PL no longer immediately shows on-hand
- This fixes the phantom inventory problem at the source
- External app reads the ERP in-transit state and presents the dashboard
- Manual entry for non-EDI 3PLs happens in the app (or a simple ERP screen) and updates the in-transit location
- Lane table, aging alerts, filtering — all in the external app

### Pros

- Fixes the root cause (phantom inventory) in the ERP
- Every downstream system, report, and query benefits — not just the dashboard
- Dashboard can be modern, fast, purpose-built
- Clean separation: ERP owns the data, app owns the experience
- Scales — future allocation features can be added without ERP UI constraints

### Cons

- Requires both ERP modification AND a new app — more total effort
- ERP changes need careful rollout to avoid disrupting billing
- Two codebases to maintain
- Phasing is important — ERP changes should be proven before the app relies on them

### Optimizes For

Correctness + experience, long-term foundation

---

## Comparison Matrix

| Factor | A (ERP Only) | B (App Only) | C (Hybrid) |
|---|---|---|---|
| Fixes phantom inventory | Yes | **No** | Yes |
| Planner UX quality | Limited by AS400 | Modern | Modern |
| ERP modification required | Heavy | None/Minimal | Moderate |
| Speed to first value | Slower | Fastest | Medium |
| Risk to existing operations | Higher | Lowest | Moderate |
| Long-term scalability | Constrained | Limited (data split) | Best |
| Manual entry workflow | In ERP | In app | Flexible |

---

## Yard Status — Lightweight Proposal

Since there is no system signal for "on the yard but not yet unloaded," a simple status-bump approach is proposed:

- When a load is expected to arrive (based on lane table), the dashboard shows it as **"Expected Today"**
- A receiving clerk or gate attendant taps a button (mobile-friendly) to mark it **"On Yard"**
- Carlisle scan moves it to **"Receiving"** → then **"Received"**

This adds one manual touchpoint but gives planners the one piece of information they are currently calling about. Could be as simple as a bookmark on a phone that shows today's expected arrivals with a "Mark Arrived" button.

---

## Enhancement Flag: Carrier Tracking (Out of Scope)

If carrier GPS/ETA data were available in the future, it would directly improve:

- Transit time accuracy (real ETA vs. estimated)
- Automatic "On Yard" detection (geofencing)
- Proactive alerting for delays

This is out of scope for the current effort but would layer cleanly onto Approach B or C.

---

## Decision Status

**No solution has been selected.** This document captures options for evaluation by Supply Chain, IT, and Plant Operations leadership.
