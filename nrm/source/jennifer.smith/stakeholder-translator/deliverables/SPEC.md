# SPEC — Stakeholder Translator

## Overview

An internal web tool that converts technical program updates (and other IT communications) into audience-specific versions tailored to three business lenses: **Operations**, **Accounting/Finance**, and **Sales/Marketing**. The tool uses Azure OpenAI (GPT-4o) to rewrite a single technical input into translations that each audience can plan around and trust — without requiring the author to manually reframe the same update three times.

This addresses a recurring problem on the P2P modernization program: IT communicates too technically, and stakeholders across Operations, Finance, and Sales receive messages they cannot act on. The tool enforces a consistent communication framework (the Stakeholder Communication Guide) so every translation follows the right "business lens."

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 — Domain** | IT Strategy, Governance & PMO |
| **Level 2 — Capability** | Performance & Metrics |
| **Level 3 — Sub-Capability** | Stakeholder Communication |

## Users & Personas

| Persona | Description | Goal |
|---------|-------------|------|
| **IT Program Lead** | Leads the modernization program; authors technical updates weekly | Translate one update into 2–3 audience-ready versions in under 2 minutes |
| **IT Team Member** | Engineers, analysts, project coordinators on the IT team (~5–15 people) | Quickly produce business-friendly summaries of technical changes for stakeholder distribution |

All users authenticate via **Entra ID** (Microsoft identity). No external or anonymous access.

## User Journeys

### Journey 1 — Translate a Pasted Update

1. User opens the app and authenticates via Entra ID.
2. User pastes a technical update into the input text area.
3. User selects which lenses to generate (any combination of Operations, Accounting/Finance, Sales/Marketing — at least one required).
4. User selects tone preset: **Formal**, **Conversational**, or **Executive Summary**.
5. User selects length preset: **Brief** (2–3 sentences) or **Standard** (one paragraph).
6. User clicks **Translate**.
7. The app sends the input + selected options to the backend, which calls Azure OpenAI with the Stakeholder Communication Guide embedded in the system prompt.
8. The app displays the generated translation(s) in side-by-side (desktop) or stacked (mobile) cards — one card per selected lens.
9. User reviews and optionally **edits** any translation inline.
10. User copies individual translations to clipboard, or downloads all selected lenses as a single Word document with one section per lens.

### Journey 2 — Translate an Uploaded File

1. User opens the app and authenticates via Entra ID.
2. User uploads a `.txt` or `.docx` file containing the technical update.
3. The app extracts the text content and displays it in the input area for review.
4. User proceeds with steps 3–10 from Journey 1.

## Functional Requirements

| # | Requirement |
|---|-------------|
| FR-01 | The app shall accept technical update text via a text area input (paste or type), with a maximum input limit of 3,000 words. The UI shall display a live word count and block submission if the limit is exceeded. |
| FR-02 | The app shall accept `.txt` and `.docx` file uploads, extracting text content into the input area. |
| FR-03 | The app shall allow the user to select one or more target lenses: Operations, Accounting/Finance, Sales/Marketing. At least one lens must be selected to translate. |
| FR-04 | The app shall provide a tone selector with three presets: Formal, Conversational, Executive Summary. |
| FR-05 | The app shall provide a length selector with two presets: Brief (2–3 sentences), Standard (one paragraph). |
| FR-06 | The app shall send the input text, selected lenses, tone, and length to a server-side API that calls Azure OpenAI (GPT-4o). |
| FR-07 | The system prompt shall embed the full Stakeholder Communication Guide, including the focus areas, good communication answers, and "avoid" lists for each lens. |
| FR-08 | The app shall display generated translations in separate, clearly labeled cards — one per selected lens. |
| FR-09 | Each translation card shall be inline-editable so the user can refine the output before copying or downloading. |
| FR-10 | Each translation card shall have a "Copy to Clipboard" button. |
| FR-11 | The app shall provide a "Download as Word" action that produces a single `.docx` file with all selected lenses as headed sections. |
| FR-12 | The app shall show a loading/progress indicator while the API call is in flight. |
| FR-13 | The app shall display meaningful error messages if the API call fails (e.g., quota exceeded, network error). |
| FR-14 | The app shall require Entra ID authentication; unauthenticated users are redirected to login. |

## Non-Functional Requirements

| # | Requirement |
|---|-------------|
| NFR-01 | **Performance:** Translation responses shall return within 10 seconds for inputs up to 2,000 words. |
| NFR-02 | **Security:** The Azure OpenAI API key shall never be exposed to the client; all LLM calls go through the server-side API. |
| NFR-03 | **Security:** Authentication via Entra ID; no anonymous access. Authorization stub layer for future role-based access. |
| NFR-04 | **Accessibility:** WCAG 2.1 AA compliance — keyboard navigable, screen-reader friendly, sufficient contrast. |
| NFR-05 | **Responsiveness:** Fully usable on desktop (1280px+) and mobile (375px+). Cards display side-by-side on desktop, stacked on mobile. |
| NFR-06 | **Hosting:** Azure Static Web Apps with managed Node.js API backend. |
| NFR-07 | **Persistence:** Ephemeral — no data is stored. Input and output exist only in the user's browser session. |
| NFR-08 | **Reliability:** Graceful degradation if Azure OpenAI is unavailable — clear error messaging, no data loss of user input. |
| NFR-09 | **File upload size:** Limit uploads to 500 KB to prevent abuse. |

## Out of Scope

- **History or saved translations** — the tool is ephemeral by design.
- **Email integration** — users copy/download and distribute manually.
- **Custom lens creation** — only the three predefined lenses are supported.
- **Multi-language support** — English only.
- **Feedback loop or rating system** — not included in v1.
- **PDF upload** — only `.txt` and `.docx` are supported.
- **Admin panel or user management** — Entra ID handles identity; no in-app user management.

## Success Criteria

| # | Criterion |
|---|-----------|
| SC-01 | A user can paste a 500-word technical update, select all three lenses, and receive translations within 10 seconds. |
| SC-02 | Each generated translation clearly reflects the communication focus defined in the Stakeholder Communication Guide for that lens. |
| SC-03 | Users can edit, copy, and download translations without leaving the app. |
| SC-04 | The tool is usable on both desktop and mobile browsers. |
| SC-05 | No Azure OpenAI credentials are exposed in client-side code or network requests visible to the browser. |
| SC-06 | All users authenticate via Entra ID before accessing the tool. |

## Open Questions

| # | Question | Impact | Status |
|---|----------|--------|--------|
| OQ-01 | What is the Azure OpenAI deployment name and endpoint URL? | Needed for backend configuration before implementation. | **Open** — owner needs to locate or provision Azure OpenAI resource. |
| ~~OQ-02~~ | ~~Should there be a character/word limit on input to control token costs?~~ | ~~Affects FR-01 and API cost management.~~ | **Resolved** — Yes. 3,000-word cap added to FR-01. |
| ~~OQ-03~~ | ~~Is there access to an existing SWA resource group, or does one need to be provisioned?~~ | ~~Affects infrastructure setup.~~ | **Resolved** — Platform Engineer will provision a new resource group during infrastructure setup. No action needed from the user. |

## Reference

The Stakeholder Communication Guide is stored alongside this spec at:
`deliverables/stakeholder-translator/STAKEHOLDER-COMMUNICATION-GUIDE.md`

This guide is embedded in the system prompt and governs how each lens translation is generated.
