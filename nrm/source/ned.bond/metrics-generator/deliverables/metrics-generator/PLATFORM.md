# AID Quarterly Metrics Generator — Platform Classification

> **Status:** Draft — Awaiting Approval
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-15
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application (Python CLI tool) |
| **Secondary Category** | None |
| **Frontend** | N/A — no UI; CLI invocation only |
| **Backend** | N/A — local Python script, no hosted service |
| **API Style** | N/A |
| **Persistence Tier** | None — file I/O only (reads Excel, writes PowerPoint) |
| **Persistence Technology** | N/A |
| **Data Characteristic** | N/A |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | N/A — no network services or APIs |
| **Authorization Mode** | N/A |
| **AI/GenAI Application** | No |

---

## Category 1 — Application (Python CLI Tool)

### Classification Rationale

The spec describes a **single-user, on-demand CLI utility** that reads local Excel files and writes a PowerPoint file. It is not an integration (no system-to-system data movement), not an analysis (no exploratory or statistical work), and not a visualization (the output is a static PowerPoint, not an interactive dashboard). It is most accurately classified as an **Application** — a standalone utility that a user invokes to perform a defined task.

However, this application falls entirely outside the standard web-app platform matrix:

- **No web frontend** — the user runs `python generate_metrics_ppt.py` from a command line.
- **No hosted backend** — the script runs on the user's workstation or a network-accessible machine.
- **No persistence layer** — the tool reads input files and writes output files. No database.
- **No authentication** — a local CLI tool with no network exposure.
- **No Azure infrastructure** — nothing to provision, no deployment pipeline.

This is a **local Python script refactoring project**. The platform is Python 3.10+ on a developer workstation.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Runtime | Python 3.10+ | Existing codebase. Spec NF5 requires Python 3.10+. |
| Config format | YAML (PyYAML) | Human-readable, lightweight. Resolves OQ1. Spec NF4 allows a YAML parser. |
| Excel parsing | openpyxl | Existing dependency. Spec NF4 mandates continuation. |
| Slide generation | python-pptx | Existing dependency. Spec NF4 mandates continuation. |
| Testing framework | pytest | Standard Python test runner. Spec SC7 requires pytest. |
| Hosting | None — local execution | Spec C3: "The tool will remain a CLI script executed on-demand." |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | 1 (single operator) | → No persistence needed |
| Data complexity | Read-only Excel files, write-only PowerPoint | → File I/O, not a database workload |
| Shared data | No — single user runs the tool sequentially | → No concurrent access concerns |
| Data volume | 5 Excel files, ~14 weeks, ~10 members, ~15 vendors | → Trivial; in-memory processing sufficient |
| Compliance | None | → No audit or regulatory persistence requirements |

**Decision: No persistence tier.** The tool operates exclusively on local files.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🧪 Tester |
| **Pre-Release** | 🛡️ Auditor |

**Agent rationale:**
- **⚡ Developer** — Refactors the monolithic script into modules, creates config loading, wires up the summary slide, adds error handling. This is the core work.
- **🧪 Tester** — Writes unit tests for data-loading and aggregation functions per spec SC7.
- **🛡️ Auditor** — Pre-release OWASP validation. Even a CLI tool must be audited for file path injection, dependency vulnerabilities, and other OWASP items before release.
- **🎨 Designer** — Not needed. No UI. Slide aesthetics are prescribed by `template.pptx` and existing brand constants.
- **🏗️ Platform Engineer** — Not needed. No Azure infrastructure.

---

## Platform Constraints

- **No Azure resources.** Do not provision App Service, SWA, Functions, or any cloud infrastructure. This tool runs locally.
- **No database.** Do not introduce SQLite, MySQL, or any persistence layer. The tool reads Excel and writes PowerPoint — that is the full I/O model.
- **No web framework.** Do not introduce Flask, FastAPI, Django, or any HTTP server. This is a CLI tool.
- **No authentication.** Do not introduce Entra ID, OneLogin, or any auth mechanism. There are no network services.
- **Existing dependencies only.** The tool uses `openpyxl` and `python-pptx`. Adding `PyYAML` for config loading is approved. No other heavyweight dependencies without justification (spec NF4).
- **Visual parity is mandatory.** The refactored tool must produce output visually identical to the current tool for the same input data (spec NF3, SC3). No slide layout or chart redesign.
- **Python 3.10+ only.** Do not use features from 3.12+ unless confirmed available on the operator's machine.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:**

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple — read files, aggregate numbers, build slides | No rich domain rules, no workflows, no state machines |
| Bounded contexts | Single concern — quarterly metrics generation | One input-to-output pipeline, no distinct business areas |
| Persistence tier | None | Well below the Enterprise threshold |
| Expected lifespan | Medium — quarterly utility, evolving slowly | Longevity is moderate but complexity doesn't warrant DDD |

**Decision:** Agents must use **standard modular architecture with separation of concerns**. Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories). The appropriate design for this project is a clean module decomposition:

- **Config module** — loads and validates YAML configuration
- **Data module(s)** — reads and aggregates Excel data
- **Slide module(s)** — builds PowerPoint slides
- **Main orchestrator** — wires config → data → slides → output

This aligns with spec NF1 (modularity) and NF2 (testability) without over-engineering.

---

## Open Question Resolutions

| # | Question | Resolution | Rationale |
|---|----------|------------|-----------|
| **OQ1** | Config format — YAML, TOML, or JSON? | **YAML (PyYAML)** | Human-readable, minimal syntax, widely used for config files. PyYAML is lightweight and spec NF4 explicitly allows it. TOML is also viable but YAML is more familiar to the operator persona. JSON lacks comments, making it poor for config files that need inline documentation. |
| **OQ2** | Summary slide — hours only or hours + ticket counts? | **Both hours AND ticket counts** | The existing `build_summary_slide()` function accepts both hours and ticket count data in its signature. Aggregating both provides a complete AID-wide picture. Omitting either would leave gaps in the executive summary. |
| **OQ3** | Team extensibility — how extensible does the config model need to be? | **List-based config model** | Teams are defined as a list of team objects in `config.yaml`. Adding a new team means appending an entry to the list with the team's key, display label, member names, filters, and extra KPI flags. No code change required. The spec (A3) notes team count stays small (4–6), so no auto-discovery or dynamic registration needed — just a clean list structure. |

---

## Technology Stack Summary

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| **Language** | Python | 3.10+ | Existing; spec NF5 |
| **Config** | PyYAML | Latest | New dependency; approved per NF4 |
| **Excel parsing** | openpyxl | Existing | No change |
| **Slide generation** | python-pptx | Existing | No change |
| **Test framework** | pytest | Latest | For unit tests per SC7 |
| **Template** | template.pptx | Existing asset | Brand template; not modified by this project |

---

## Security Posture (CLI Tool)

Even though this is a local CLI tool with no network exposure, the following security considerations apply and must be validated by 🛡️ Auditor:

| Control | Applicability | Notes |
|---------|--------------|-------|
| **Input validation** | Yes | File paths from config must be validated. No path traversal via config values. |
| **Dependency vulnerabilities** | Yes | `openpyxl`, `python-pptx`, `PyYAML` must be scanned for known CVEs. |
| **No secrets in code** | Yes | No hardcoded credentials (not expected, but verify). |
| **File handling safety** | Yes | Handle missing files gracefully (spec F17). Don't write to arbitrary paths. |
| **Injection via Excel data** | Low risk | Data is read numerically/textually and rendered into PowerPoint — not executed. Still validate no formula injection risks in openpyxl handling. |
| **OWASP LLM Top 10** | N/A | Not an AI/GenAI application. |

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| | None — all technologies within approved set or self-evidently appropriate for a local CLI tool | | |

**Note:** The standard platform matrices are oriented toward web applications and cloud services. This project's "no hosting / no persistence / no auth" classification is not a deviation — it's the correct classification for a local CLI utility. No exception is needed; the matrices simply don't apply to several dimensions.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-15 | 🏛️ Architect | Initial classification |
