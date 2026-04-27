# KG → LBS Order Management
### Seaboard Foods — Pork Division Demo App

---

## Starting the Application Locally

### Prerequisites
- Node.js 18+ installed
- A terminal (PowerShell, Command Prompt, or VS Code integrated terminal)

### Steps

```
cd source\kgtolbs\frontend
npm install
npm run dev
```

Then open your browser to **http://localhost:5173** (or the next available port shown in the terminal).

---

## What the App Does

A pork loin order management tool that converts KG weights to LBS for US customers.

**Sidebar navigation (5 items):**
- **Dashboard** — conversion factor, live order counts, recent orders table
- **New Order** — build an order by customer with real-time KG→LBS and Ext. $ per line; import an EDI 850 PO file to pre-fill
- **Order Review** — list of all completed orders; click any row to open the detail
- **Draft Orders** — list of saved draft orders with live badge count; click any row to open
- **Settings** — configure default conversion precision

**Order Detail screen** (reached from Order Review or Draft Orders):
- Shows all line items with Ext. KG, Ext. LBS, $/cwt, and Ext. $ columns
- Footer totals match the Est. Value header card
- Completed orders: Export Excel / Word / PDF + Generate EDI buttons
- Draft orders: Complete Order + Delete Draft buttons
- Generate EDI navigates to the EDI Output screen with a Back button to return

**EDI Import (on New Order screen):**
- Click **Import EDI PO** button next to the customer dropdown
- Accepts `.edi`, `.x12`, or `.txt` files in X12 EDI 850 format
- Pre-fills item quantities; shows a warning if any items are unrecognized or if precision doesn't match the customer's default
- Sample test files are at: `C:\Users\doug.engleman\OneDrive - Seaboard Corporation\Desktop\AID\Week3\`

---

## Item Catalog (11 items)

| Item # | Description | Unit KG | $/cwt |
|---|---|---|---|
| 80137 | Boneless Pork Loin CC St-on VP | 3.20 | $168.00 |
| 80138 | Pork Bnls PK Ln CC 9/Up St-On | 4.10 | $173.00 |
| 80139 | Pork Bnls Loin CC STOn cd dt | 3.50 | $165.00 |
| 80140 | Pork Bnls Loin, Cap off Strap on, combo | 22.50 | $161.00 |
| 80141 | Pork Boneless Loin VP | 2.90 | $163.00 |
| 80142 | Pork Boneless Loin VP | 3.10 | $165.00 |
| 80143 | Boneless Pork Loin CC St-on VP | 3.40 | $168.00 |
| 80144 | Boneless Pork Loin CC St-on VP | 3.80 | $170.00 |
| 80145 | Boneless Loin, Strap On, CC (fresh) | 3.00 | $167.00 |
| 80146 | Boneless Loin, Strap On, CC (frozen) | 3.00 | $158.00 |
| 80157 | Bnls Loin Str-Off 8/up 1x5 | 19.00 | $162.00 |

---

## Customers & Precision

| Customer | ID | Default Precision |
|---|---|---|
| Northern Protein Inc. | NPI001 | 4 decimal places |
| Midwest Pork Collective | MPC002 | 6 decimal places |
| Heartland Food Distributors | HFD003 | Full precision |

When a customer is selected on the New Order screen, precision auto-updates to their default.

---

## Demo Data

The app ships with **9 seed orders** across 3 customers:

| Order | Customer | Status | Lines |
|---|---|---|---|
| ORD-0001 | Northern Protein Inc. | Draft | 80137×350, 80141×360, 80145×350 |
| ORD-0002 | Northern Protein Inc. | Completed | 80138×260, 80139×300, 80143×315, 80144×280, 80157×56 |
| ORD-0003 | Northern Protein Inc. | Completed | 80137×350, 80142×340, 80145×350, 80146×345 |
| ORD-0004 | Midwest Pork Collective | Draft | 80140×50, 80146×345 |
| ORD-0005 | Midwest Pork Collective | Completed | 80139×300, 80141×360, 80144×280 |
| ORD-0006 | Midwest Pork Collective | Completed | 80140×55 |
| ORD-0007 | Heartland Food Distributors | Draft | 80143×315, 80144×280, 80157×56 |
| ORD-0008 | Heartland Food Distributors | Completed | 80138×260, 80145×350, 80146×345 |
| ORD-0009 | Heartland Food Distributors | Completed | 80137×350, 80141×360 |

---

## Data Persistence

**All order data is saved in your browser's localStorage** — no database or server required.

- Orders you create, complete, or delete are saved automatically.
- Closing and reopening the browser **preserves all data**.
- Stopping and restarting `npm run dev` **preserves all data** (the app just re-reads localStorage).
- localStorage key: `kgtolbs_orders`

### Confirming Your Data Is Still There

1. Start the app with `npm run dev` and open the browser.
2. The **Dashboard** shows the Completed Orders and Draft Orders counts.
3. Click **Order Review** in the sidebar — all completed orders should be listed.
4. Click **Draft Orders** in the sidebar — all draft orders should be listed.

### Resetting to the 9 Demo Orders

To wipe saved data and reload the original 9 seed orders:

1. Open browser DevTools (`F12`)
2. Go to **Application → Local Storage → http://localhost:5173**
3. Delete the key `kgtolbs_orders`
4. Refresh the page — the 9 demo orders will reappear

---

## Running Tests

```
cd source\kgtolbs\frontend
npm test
```

Expected result: **133 tests passed** across 7 test files.

---

# Welcome to Your AI-Powered Workspace

**AID Framework** — AI Assisted Developer

> To check the current version, type `/aid-version` in Copilot chat, or ask any agent: *"What version is AID?"*

## Quick Start — VS Code Shortcuts

### Zen Mode (Distraction-Free Editing)
| Action | Shortcut |
|---|---|
| **Enter Zen Mode** | `Ctrl + K`, then `Z` |
| **Exit Zen Mode** | Press `Esc` twice |

### Full Screen
| Action | Shortcut |
|---|---|
| **Toggle Full Screen** | `F11` |

> **Tip:** Combine Zen Mode + Full Screen for a completely immersive experience.

---

## Getting Started with Copilot

### 1. Pick a Model
Open the Copilot chat panel (`Ctrl + Shift + I`) and select your preferred model from the model picker dropdown at the top of the chat.

### 2. Start a Project
Type a prompt like one of these in Copilot chat to kick things off:

> **@project-manager** I need to build a new application for [describe your need].

> **@project-manager** Plan a project for [describe your goal].

The **Project Manager** agent will orchestrate the full spec-driven workflow — gathering requirements, designing, planning, and coordinating the AI team to build your solution.

### 3. Available Agents
The AI team includes specialized agents that the Project Manager coordinates:

| Agent | Role |
|---|---|
| **Project Manager** | Orchestrates workflows, sequences tasks, delegates to the team |
| **Business Analyst** | Gathers requirements, authors specs |
| **Architect** | Selects platforms and technologies |
| **Designer** | Creates UI/UX prototypes |
| **Developer** | Builds application code |
| **Integrator** | Builds data pipelines and integrations |
| **Tester** | Writes and runs tests |
| **Auditor** | Security review and compliance |
| **Release Manager** | Git operations and deployment |

You can also invoke any agent directly by typing `@agent-name` in chat.

---

## Workflow Overview

```
Specify → Prototype → Classify → Plan → Tasks → Implement → Release
```

Each phase has a human approval gate — you stay in control while the AI team does the heavy lifting.
