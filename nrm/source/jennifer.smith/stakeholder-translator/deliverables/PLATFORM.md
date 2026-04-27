# Stakeholder Translator — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-06
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React SWA (Azure Static Web Apps) |
| **Backend** | SWA built-in API function (Node.js) |
| **API Style** | REST (single endpoint) |
| **Persistence Tier** | None — ephemeral by design |
| **Persistence Technology** | N/A — no data stored |
| **Data Characteristic** | Stateless — input/output exists only in the browser session |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Microsoft Entra ID |
| **Authorization Mode** | Authentication-only (Entra ID gate). Stub authorization layer for future RBAC. |
| **AI/GenAI Application** | Yes — Azure OpenAI GPT-4o for text translation |

---

## Category 1 — Application

### Classification Rationale

SPEC.md describes a browser-based tool where users paste text, select options, and receive AI-generated translations — classic Application category signals. Both user journeys describe a human interacting with a UI (text input, lens selection, inline editing, copy, download). There is no data movement between systems (not Integration), no exploratory analysis (not Analysis), and no standalone reporting (not Visualization). Single category.

The prototype confirms a single-screen SPA with straightforward input→output flow.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Default for all pro-code web apps. SWA provides global CDN, free SSL, SPA routing, and built-in Entra ID auth. |
| **Backend** | SWA built-in API function (Node.js) | User explicitly selected Node.js. The API is a thin proxy: receives input + options, calls Azure OpenAI, returns translations. SWA managed functions deploy alongside the frontend as one unit — no separate App Service needed. |
| **AI Service** | Azure OpenAI (GPT-4o) | Existing resource. API key stored in SWA application settings (server-side env var), never exposed to client. |

### Why SWA Built-in API (Not App Service)

| Signal | Assessment |
|--------|------------|
| API complexity | Single endpoint (`POST /api/translate`) — no routing framework needed |
| Stateless | No sessions, no database, no background jobs |
| Auth | SWA built-in Entra ID integration handles auth before the function is invoked |
| Deployment | One `swa deploy` — frontend + API deploy together |
| Cost | SWA Standard plan includes API functions — no additional compute cost |

App Service would be over-engineering for a single stateless proxy endpoint.

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | ~5–15 concurrent (IT team) | No shared data → no persistence needed |
| Data complexity | None — no data model | Nothing to store |
| Multi-device | No — each session is independent | No sync needed |
| Shared data | No — each user's input/output is private and ephemeral | No shared state |
| Data volume | Zero rows | N/A |
| Compliance | None — no data retained | No regulatory requirements |

**Tier verdict:** No persistence. SPEC.md explicitly states ephemeral design — input and output exist only in the user's browser session. Do not introduce localStorage, IndexedDB, or any database.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer (frontend + API architecture), 🎨 Designer (component design review), 🧪 Tester (testing strategy) |
| **Implement** | ⚡ Developer (build code), 🎨 Designer (design review), 🧪 Tester (write and run tests), 🛡️ Auditor (security audit), 📋 Documentor (documentation) |

**Note:** 🏗️ Platform Engineer is **not** needed. SWA with built-in API requires no Bicep templates, no App Service, no managed identity provisioning. SWA deployment is handled by ⚡ Developer. If SWA infrastructure-as-code is needed later, 🏗️ Platform Engineer can be brought in.

---

## Platform Constraints

- **Single SWA deployment** — React frontend + Node.js API function deploy as one unit. No separate backend service.
- **No persistence layer** — ephemeral by design. Do not introduce localStorage, IndexedDB, or any database.
- **Entra ID authentication required** — SWA built-in auth with `allowedRoles: ["authenticated"]` in `staticwebapp.config.json`. No anonymous access to the app or API.
- **Authorization stub** — include pluggable authorization abstraction per `identity-auth` skill. Ships as pass-through stub; can be swapped for real RBAC later.
- **API key server-side only** — Azure OpenAI API key stored as SWA application setting. Never sent to the client. The frontend calls `/api/translate`, which proxies to Azure OpenAI.
- **Single API endpoint** — `POST /api/translate`. Accepts `{ text, lenses[], tone, length }`, returns `{ ops?, acctg?, sales? }`.
- **TypeScript mandatory** — all frontend and API code must be TypeScript.
- **Seaboard design system** — full compliance with `design-system/SKILL.md` including Premium Visual Quality standard. Uses Primary Blue (`#02519B`), Accent Orange (`#F0682E`), Lato font, Material Icons.
- **WCAG 2.1 AA** — full accessibility compliance per SPEC.md NFR-04.
- **Responsive** — desktop (1280px+) and mobile (375px+) per SPEC.md NFR-05.
- **Input limit** — 3,000-word cap enforced client-side and server-side.
- **File upload** — `.txt` and `.docx` only, 500 KB max, text extraction happens client-side.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:**

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Thin proxy — format a prompt, call an API, return results | No domain rules, no state machines, no workflows |
| Bounded contexts | Single concern — translate text | No context boundaries |
| Persistence tier | None | Far below Enterprise threshold |
| Expected lifespan | Internal team tool | Not an evolving enterprise system |
| Domain language | Generic (input, lens, tone, translation) | No specialized business vocabulary |

**Architecture directive:** Use standard component-based React architecture. Do not introduce DDD patterns. The appropriate structure is:

```
source/stakeholder-translator/
├── frontend/               # React SPA (Vite + TypeScript)
│   ├── src/
│   │   ├── components/     # React components (TextInput, LensSelector, TranslationCard, etc.)
│   │   ├── hooks/          # Custom hooks (useTranslate, useWordCount)
│   │   ├── types/          # TypeScript interfaces
│   │   ├── utils/          # Client-side utilities (file extraction, word counting)
│   │   └── styles/         # CSS modules + theme tokens
│   ├── api/                # SWA managed API functions
│   │   └── translate/      # POST /api/translate — Azure OpenAI proxy
│   └── public/
├── staticwebapp.config.json
└── package.json
```

---

## AI / GenAI Considerations

| Concern | Approach |
|---------|----------|
| **Prompt injection** | The system prompt is server-side only. User input is passed as the `user` message, never concatenated into the system prompt string. |
| **Data privacy** | No user input is stored. Azure OpenAI enterprise deployment — data is not used for model training. |
| **Token cost management** | 3,000-word input cap. Server-side validation rejects oversized requests. |
| **Model availability** | Graceful degradation — if Azure OpenAI returns an error, the API returns a structured error and the frontend shows a retry-capable error state. User input is preserved. |
| **Hallucination risk** | Low — the task is rewriting (not generating facts). The system prompt constrains output to the Stakeholder Communication Guide framework. |

---

## Exception Requests

None. All technologies are within approved matrices.
