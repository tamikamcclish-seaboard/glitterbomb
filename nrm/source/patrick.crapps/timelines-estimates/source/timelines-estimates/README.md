# TimeLines-Estimates

An interactive single-page web application that guides users through a structured questionnaire about a software development project and produces a round-hour effort estimate and calendar-day timeline. The estimation model is calibrated for AI-assisted development using a spec-driven, multi-agent workflow.

The app runs entirely client-side with no backend dependency — everything computes in the browser.

## How to Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`

## How to Build

```bash
npm run build
```

Output is written to `dist/`.

## How to Run Tests

```bash
npm test                        # Single run (vitest)
npm run test:watch              # Watch mode
npm run test:coverage           # Single run with coverage report
npx playwright test             # E2E tests (Playwright)
```

## Estimation Model

The calculator takes questionnaire answers and assumptions, then walks through a pipeline of multipliers and reductions to produce a final hour estimate and calendar timeline.

### Base Hours

Each work-item category has a reference effort table defining how many hours a task takes without any scaling or acceleration. Categories include:

| Category | Examples |
|----------|----------|
| Workflow | Requirements, prototyping, planning, git ops |
| Frontend | SPA scaffold, design system integration, per-screen implementation |
| Backend | API scaffold, per-endpoint implementation |
| Database | Schema design and migrations |
| Auth | Entra ID / OneLogin setup, RBAC, ABAC |
| Integration | Third-party APIs, data sources, event-driven (SignalR/WS) |
| Testing | Unit, integration, E2E, performance tests |
| Security | OWASP audits, full audit with Snyk and pen testing |
| Deployment | CI/CD pipelines, IaC, per additional environment |
| Documentation | README through full wiki with ADRs |

### Scope Multiplier

Scales effort for size-sensitive categories (Frontend, Backend, Database, Auth, Integration, Testing) based on the larger of screens/features count or API endpoint count:

| Size | Multiplier |
|------|-----------|
| None | 0.0 |
| Small | 1.0 |
| Medium | 1.5 |
| Large | 2.2 |
| Enterprise | 3.0 |

### Complexity Multiplier

Scales effort based on overall project complexity:

| Complexity | Multiplier |
|------------|-----------|
| Simple | 1.0 |
| Moderate | 1.3 |
| Complex | 1.7 |
| Very Complex | 2.2 |

### AI Acceleration Factor

Reduces effort on tasks where AI agents can accelerate delivery. The default AI factor is **0.70** (70% reduction). Each line item is tagged as:

- **Yes** — fully acceleratable. Hours = base × aiFactor (e.g., 10h × 0.70 = 3h remain)
- **Partial** — blended reduction. Each partial item has a blend factor (0–1) controlling how much of the task is AI-acceleratable. Hours = base × (blendFactor × aiFactor + (1 − blendFactor))
- **No** — no reduction. The task requires full human effort (e.g., requirements gathering, planning)

### Rework Buffer

Adds a percentage buffer on top of the subtotal for bugs, revisions, scope clarifications, and surprises. Default is **10%**.

### Calendar Days

Converts total hours to working days using productive hours per day (default **6 hours**). The calculator then projects a start date (today) and end date, skipping weekends.

**Formula:** `calendarDays = ⌈totalHours / hoursPerDay⌉`

## Deploying to Azure Static Web Apps

1. Build the project:
   ```bash
   npm run build
   ```
2. Deploy the `dist/` directory to Azure Static Web Apps (via CLI, GitHub Actions, or Azure DevOps pipeline).
3. Security headers are configured in `staticwebapp.config.json`, including:
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `X-XSS-Protection: 1; mode=block`
   - `Referrer-Policy: strict-origin-when-cross-origin`
4. The Content Security Policy blocks all external resources — no CDN dependencies. All assets are self-hosted.

## Browser Requirements

- Modern browser required (Chrome, Edge, Firefox, Safari)
- HTTPS required for the Clipboard API (copy-to-clipboard functionality)
- CSP policy blocks all third-party scripts — the app loads no external resources
- All fonts are self-hosted (Lato)
