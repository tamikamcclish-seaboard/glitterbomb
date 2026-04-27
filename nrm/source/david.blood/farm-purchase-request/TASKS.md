# TASKS ΓÇö Farm Purchase Request System

> **Spec:** [SPEC.md](SPEC.md) | **Prototype:** [PROTOTYPE.md](PROTOTYPE.md) | **Platform:** [PLATFORM.md](PLATFORM.md) | **Plan:** [PLAN.md](PLAN.md)

---

## Progress

| Milestone | Tasks | Completed | Status |
|-----------|-------|-----------|--------|
| M1 ΓÇö Walking Skeleton | 1ΓÇô6 | 6/6 | Γ£à |
| M2 ΓÇö Shop Experience | 7ΓÇô12 | 6/6 | Γ£à |
| M3 ΓÇö Cart & Submit | 13ΓÇô17 | 5/5 | Γ£à |
| M4 ΓÇö Admin: Catalog | 18ΓÇô22 | 5/5 | Γ£à |
| M5 ΓÇö Admin: Requests | 23ΓÇô26 | 4/4 | Γ£à |
| M6 ΓÇö Polish & Tests | 27ΓÇô32 | 6/6 | Γ£à |

---

## Milestone 1 ΓÇö Walking Skeleton

Infrastructure + empty app shell + auth + database. Goal: app boots on port 4280, user logs in, sees an empty shell.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ≡ƒÅù∩╕Å Platform Engineer | Create Bicep modules (`main.bicep`, `swa.bicep`, `appservice.bicep`, `sql.bicep`) in `source/farm-purchase-request/infra/` | `az bicep build` succeeds on all files | Γ£à |
| 2 | ΓÜí Developer | Scaffold .NET 8 Minimal API project in `source/farm-purchase-request/backend/` with Swagger, health check endpoint, `SwaAuthHandler.cs`, `DevAuthHandler.cs`, `Program.cs` auth wiring per `identity-auth/SKILL.md` | `dotnet build` succeeds; `GET /api/health` returns 200 | Γ£à |
| 3 | ΓÜí Developer | Create SQL schema script (`schema.sql`) and seed script (`seed.sql`) in `source/farm-purchase-request/persistence/`. Schema creates 4 tables per PLAN.md. Seed inserts 7 categories + 16 sample items. Add a DB initializer in the backend that runs scripts against LocalDB on startup (dev only). | `dotnet run` creates LocalDB database with tables and seed data | Γ£à |
| 4 | ΓÜí Developer | Scaffold React + TypeScript project with Vite in `source/farm-purchase-request/frontend/`. Install MUI, Axios. Add `staticwebapp.config.json`, `vite.config.ts` proxy, `swaAuth.ts`, `UserProvider.tsx`, `apiClient.ts` per `identity-auth/SKILL.md`. Add `package.json` swa script. | `npm run build` succeeds; app renders "AuthenticatingΓÇª" or shell | Γ£à |
| 5 | ΓÜí Developer | Build `AppShell` layout component: `AppHeader` (gradient, logo, search input, cart button, user avatar from `useCurrentUser()`), `SideNav` (role-aware), `<Outlet/>` content area. Match `prototype/index.html` structure. | App renders header + side nav + empty content area at port 4280 | Γ£à |
| 6 | ΓÜí Developer | Set up React Router with role-based routes: Farm Manager gets `/shop`, `/shop/:category`; Procurement gets `/admin/catalog`, `/admin/requests`. Redirect based on user role from `/api/me/permissions`. Add `AuthorizationContext`, `useAuthorization` hook, `<Authorized>` component per `identity-auth/SKILL.md`. | Navigation between routes works; unauthorized routes redirect | Γ£à |

---

## Milestone 2 ΓÇö Shop Experience

Farm Managers can browse categories and search items. Read-only ΓÇö no cart yet.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 7 | ΓÜí Developer | Backend: `GET /api/categories` endpoint + `GET /api/items?category=&search=` endpoint + `GET /api/items/{id}`. Wire `ICatalogService` / `CatalogService` with Dapper reading from LocalDB. | Endpoints return JSON; Swagger shows all 3 routes | Γ£à |
| 8 | ΓÜí Developer | Backend: `GET /api/me/permissions` endpoint ΓÇö reads user roles from auth claims, returns `{ role, permissions[] }` | Endpoint returns correct role for authenticated user | Γ£à |
| 9 | ΓÜí Developer | Frontend: `CategoryGrid` + `CategoryCard` components on `/shop` home page. Fetch categories from API. Display 7 cards with icons matching prototype. Click navigates to `/shop/:category`. | Home page shows 7 category cards; clicking navigates to category view | Γ£à |
| 10 | ΓÜí Developer | Frontend: `ProductGrid` + `ProductCard` components. Used on category view (`/shop/:category`) and search results. Fetch items from API. Display name, description, category chip, icon area. Match prototype card design. | Category page shows filtered product cards | Γ£à |
| 11 | ΓÜí Developer | Frontend: `SearchBar` component in `AppHeader`. On input, filters items via `GET /api/items?search=`. Show results in `ProductGrid` on shop home page. Debounce input 300ms. | Typing in search filters items in real-time | Γ£à |
| 12 | ≡ƒº¬ Tester | Write backend unit tests for `CatalogService` (search, filter by category, get by ID) + API integration tests for `/api/categories`, `/api/items`. Write frontend component tests for `CategoryCard`, `ProductCard`. | All tests pass 100% | Γ£à |

---

## Milestone 3 ΓÇö Cart & Submit

Farm Managers can add items to cart, adjust quantities, and submit a purchase request.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 13 | ΓÜí Developer | Frontend: `useCart` hook ΓÇö client-side state: `addItem(item)`, `removeItem(id)`, `updateQty(id, qty)`, `clearCart()`, `cartItems`, `totalItems`. Cart badge on header updates. | Cart state works; badge shows count | Γ£à |
| 14 | ΓÜí Developer | Frontend: `CartPanel` slide-out + `CartItem` component. Backdrop blur overlay, spring animation. Display items with qty +/ΓêÆ, remove button. Empty state when cart is empty. Match prototype cart design. | Cart opens/closes; items display; qty adjustable; remove works | Γ£à |
| 15 | ΓÜí Developer | Frontend: Add "Add to Cart" button on `ProductCard`. Clicking adds item to cart via `useCart`. Show `Toast` notification "Added to Cart". | Clicking Add to Cart updates cart and shows toast | Γ£à |
| 16 | ΓÜí Developer | Backend: `POST /api/requests` endpoint ΓÇö accepts `{ items: [{ itemId, quantity }] }`, reads submitter from auth claims, inserts `PurchaseRequests` + `RequestLineItems` via `IRequestService` / `RequestService`. Role-gated to Farm Manager. | POST returns 201; rows in database | Γ£à |
| 17 | ΓÜí Developer | Frontend: Submit button in `CartPanel` calls `POST /api/requests`. On success, clear cart, close panel, show success `Toast`. Wire `requestService.ts`. | Submit creates request; cart clears; toast shows | Γ£à |

---

## Milestone 4 ΓÇö Admin: Catalog Management

Procurement Staff can add, edit, and deactivate catalog items.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 18 | ΓÜí Developer | Backend: `GET /api/admin/items` (includes inactive), `POST /api/admin/items`, `PUT /api/admin/items/{id}`, `PATCH /api/admin/items/{id}/active`. All role-gated to Procurement. Wire through `CatalogService`. | All 4 endpoints work; Swagger shows them; role check enforced | Γ£à |
| 19 | ΓÜí Developer | Frontend: `CatalogTable` component on `/admin/catalog`. Fetch all items via `GET /api/admin/items`. Display table with name, description, category chip, `StatusChip` (Active/Inactive), edit + deactivate action buttons. Match prototype table design. | Table renders all items with correct status and actions | Γ£à |
| 20 | ΓÜí Developer | Frontend: `ItemFormModal` for Add/Edit. Form fields: name, description, category dropdown, image URL. Spring animation, backdrop blur. On save, call `POST` or `PUT` and refresh table. Show `Toast`. | Modal opens; form submits; table refreshes; toast shows | Γ£à |
| 21 | ΓÜí Developer | Frontend: Deactivate/Activate toggle on `CatalogTable`. Calls `PATCH /api/admin/items/{id}/active`. Updates `StatusChip`. Show `Toast`. | Toggle changes item status; toast confirms | Γ£à |
| 22 | ≡ƒº¬ Tester | Write backend unit tests for admin catalog endpoints (create, update, toggle active, role enforcement). Frontend component tests for `CatalogTable`, `ItemFormModal`, `StatusChip`. | All tests pass 100% | Γ£à |

---

## Milestone 5 ΓÇö Admin: Requests

Procurement Staff can view submitted requests and mark them as received.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 23 | ΓÜí Developer | Backend: `GET /api/admin/requests` (returns all requests with line items), `PATCH /api/admin/requests/{id}/received`. Role-gated to Procurement. Wire through `RequestService`. | Both endpoints work; returns nested line items | Γ£à |
| 24 | ΓÜí Developer | Frontend: `RequestList` + `RequestCard` components on `/admin/requests`. Expandable cards with submitter avatar/initials, name, farm, date, item count, `StatusChip` (Pending/Received). Expand shows `request_line_items` table. Match prototype design. | Cards render; expand/collapse works; line items display | Γ£à |
| 25 | ΓÜí Developer | Frontend: "Mark as Received" button on pending `RequestCard`. Calls `PATCH`. Updates status to Received. Show `Toast`. | Button marks request received; status updates; toast shows | Γ£à |
| 26 | ≡ƒº¬ Tester | Write backend unit tests for request endpoints (list, mark received, role enforcement). Frontend component tests for `RequestCard`, `RequestList`. | All tests pass 100% | Γ£à |

---

## Milestone 6 ΓÇö Polish, E2E & Audit

Final visual polish, full E2E tests, and security audit.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 27 | ΓÜí Developer | `Toast` component ΓÇö slide-in from top-right with auto-dismiss (3.5s). Icon, title, message, close button. Global `useToast` hook. | Toast appears on all actions; auto-dismisses | Γ£à |
| 28 | ≡ƒÄ¿ Designer | Visual QA ΓÇö review all screens against `prototype/index.html`. Check gradient header, card hover effects, shadows, animations, status chip colors, modal backdrop blur, custom scrollbars, empty states. Flag deviations. | All screens match prototype premium quality standard | Γ£à |
| 29 | ΓÜí Developer | Fix any visual QA findings from Designer review. Responsive polish ΓÇö test at 1366├ù768, 1920├ù1080, 900px, 600px breakpoints. | All findings resolved; responsive at all breakpoints | Γ£à |
| 30 | ≡ƒº¬ Tester | Write Playwright E2E tests: UJ-1 (browse + search), UJ-2 (cart + submit), UJ-3 (catalog management), UJ-4 (view requests + mark received). | 4 E2E tests pass 100% | Γ£à |
| 31 | ≡ƒº¬ Tester | Full test suite run ΓÇö all unit + integration + E2E tests. Report cumulative pass/fail. | 100% pass, zero regressions | Γ£à |
| 32 | ≡ƒ¢í∩╕Å Auditor | Security audit ΓÇö OWASP Top 10 code review, Snyk dependency + static analysis scan, produce AUDIT.md. | AUDIT.md exists with no unresolved Critical/High | Γ£à |
