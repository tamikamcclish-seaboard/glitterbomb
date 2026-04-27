# PLAN ΓÇö USDA Report Management

> **Status:** Draft ΓÇö Pending User Approval
> **Created:** April 14, 2026
> **Author:** ΓÜí Developer | ≡ƒÄ¿ Designer | ≡ƒÅù∩╕Å Platform Engineer | ≡ƒº¬ Tester | reviewed by ≡ƒÅ¢∩╕Å Architect
> **Spec:** SPEC.md (Approved) | **Platform:** PLATFORM.md (Approved)

---

## 0. Architect Review Summary

### Violations Found: 0 hard violations. 2 coordination notes resolved inline.

#### Γ£à Security Checks ΓÇö All Clear

| Check | Verdict | Notes |
|-------|---------|-------|
| MSAL in any section | Γ£à Clean | Developer explicitly states "No MSAL. No `@azure/msal-browser`. No `@azure/msal-react`." SWA Built-in Auth only. |
| String-concatenated SQL | Γ£à Clean | EF Core LINQ + parameterized raw SQL exclusively. No string concatenation. |
| User identity from client body | Γ£à Clean | UPN and display name extracted server-side from `X-MS-CLIENT-PRINCIPAL` header. Never read from request body. |
| `AllowAnyOrigin()` CORS | Γ£à Clean | Explicit origin allowlist only. `AllowAnyOrigin()` declared prohibited (Developer ┬º2.8). |
| SQL credentials in connection string | Γ£à Clean | `Authentication=Active Directory Managed Identity` ΓÇö no `User ID` or `Password`. |
| SWA Free SKU | Γ£à Clean | Standard SKU specified with explicit platform rationale (Platform Engineer ┬º6.1, ┬º6.5). |
| Non-atomic inactivation | Γ£à Clean | Single `SaveChangesAsync()` inside an `await using var tx` transaction, committed atomically (Developer ┬º2.3). |

#### ≡ƒô¥ Coordination Notes (Resolved Inline)

**CN-1 ΓÇö SPEC NF1.2 MSAL wording vs. PLATFORM.md override:**
SPEC ┬º6.1 NF1.2 states "Authentication SHALL use Microsoft Entra ID via MSAL." PLATFORM.md ┬º3.4 and ┬º9.1 explicitly override this: SWA Built-in Authentication is the **only approved pattern** ΓÇö no MSAL, no `@azure/msal-react`. All four agent sections follow PLATFORM.md correctly. SPEC wording is superseded; no code change required. Future SPEC revisions should update NF1.2 wording to reflect SWA Built-in Auth.

**CN-2 ΓÇö Abbreviated theme token in Developer ┬º1.9 vs. authoritative Designer theme in ┬º5.1:**
Developer Section 1.9 includes a simplified `seaboardTheme.ts` snippet showing `#F0682E` as the hover color on primary buttons. Designer Section 5.1 defines the full, authoritative `theme.ts` and calls out that `#D45A27` (darker orange) must be used for the hover state on `containedPrimary` buttons to achieve ΓëÑ 4.5:1 contrast at 14px bold text. **Resolution:** `src/theme/theme.ts` from Designer ┬º5.1 is the authoritative file. Developer ┬º1.9 snippet is illustrative only. Developer must use the Designer-specified `theme.ts` during implementation.

#### Γ£à Platform Compliance ΓÇö All Clear

| Check | Verdict |
|-------|---------|
| Frontend: React + TypeScript on Azure SWA | Γ£à Compliant |
| Backend: .NET 8 on Azure App Service (Linux) | Γ£à Compliant |
| Persistence: Azure SQL Database (Enterprise tier) | Γ£à Compliant |
| Secrets: Azure Key Vault via Managed Identity | Γ£à Compliant |
| Auth: SWA Built-in (`aad` provider) | Γ£à Compliant |
| DDD: No ΓÇö layered architecture only | Γ£à Compliant |
| Component library: MUI v6 | Γ£à Compliant |

**Plan is approved for implementation pending user sign-off.**

---

## 1. Prerequisites

The following items must be completed **before implementation begins**. Implementation is blocked until each prerequisite is confirmed.

| # | Item | Owner | Blocker For |
|---|------|-------|------------|
| **P1** | Azure resource group `rg-usda-rpt-dev` must be created and the Platform Engineer's service principal must have Contributor + User Access Administrator roles | ≡ƒÅù∩╕Å Platform Engineer / Azure Admin | All infrastructure tasks |
| **P2** | Fabric notebook `nb_usda_mpr_bronze_ingest` must be parameterized to accept a `report_id` (GUID string) parameter (SPEC OQ8 resolution ΓÇö Integrator task) | ≡ƒöî Integrator | D-FAB, D18, E2E journey2 Run Now path |
| **P3** | Fabric warehouse table rename: `usda_mpr_reports` ΓåÆ `usda_reports` with `report_program` column added (Data Engineer task ΓÇö downstream sync only; does not block app) | Data Engineer | Downstream sync compatibility |
| **P4** | Fabric notebook item GUID for `nb_usda_mpr_bronze_ingest` must be retrieved from the workspace and stored in Key Vault as `FabricNotebookId` | ≡ƒÅù∩╕Å Platform Engineer | D-FAB (live path) |

> **Note on P2:** Until P2 is confirmed by the Integrator, `FabricService` is implemented against an NSubstitute stub in tests. The "Run Now" E2E journey runs with a mocked Fabric response. All other tasks proceed unblocked.

---

## 2. Implementation Sequence Overview

### Phased Milestones

| Milestone | Description | Key Deliverables |
|-----------|-------------|-----------------|
| **M0 ΓÇö Infrastructure** | Azure resources provisioned via Bicep. Managed Identity wired. Secrets populated. | SWA + App Service + SQL + Key Vault running in dev |
| **M1 ΓÇö Backend Core** | .NET API scaffold, auth middleware, EF Core entities, initial migration, service layer, global exception handling | All endpoints returning correct responses; Swagger UI operational |
| **M2 ΓÇö Frontend Core** | Project scaffold, SWA auth utilities, MUI theme, `apiClient`, hooks, `AppShell` layout | Authenticated shell loads with nav; API calls succeed end-to-end |
| **M3 ΓÇö Active Reports Feature** | `ReportsTable`, `AddReportModal` (Step 1 + Step 2), `InactivateModal`, `Notification` | Full Add + Inactivate workflows working against dev SQL |
| **M4 ΓÇö Inactive Reports + Bulk** | `InactiveReportsPage`, `BulkActionBar`, `BulkInactivateWarningDialog` | All four SPEC journeys navigable |
| **M5 ΓÇö Seed Data** | `seed_initial_reports.sql` executed against dev SQL | 13 MPR reports visible in active list |
| **M6 ΓÇö Tests** | All unit, integration, and E2E test suites green | 100% pass gate confirmed by Tester |
| **M7 ΓÇö Fabric Integration** | Live `FabricService` wired (once P2 confirmed), E2E Run Now de-mocked | Full end-to-end notebook trigger verified |

### Parallel Implementation Tracks (post-M1 scaffold)

```
Track A (Backend):  D4 ΓåÆ D5 ΓåÆ D6 ΓåÆ D7 ΓåÆ D8 ΓåÆ D9 ΓåÆ D10 ΓåÆ D23 ΓåÆ D-FAB
Track B (Frontend Core):  D2 ΓåÆ D11 ΓåÆ D12 ΓåÆ D13 ΓåÆ D14 ΓåÆ D15 ΓåÆ D22
Track C (Frontend Features):  D16 ΓåÆ D17 ΓåÆ D18 ΓåÆ D19 ΓåÆ D20 ΓåÆ D21  [starts after D15]
```

---

## 3. Agent Sections

---

## ΓÜí Developer ΓÇö Section 1: Frontend Architecture

### ΓÜí 1.1 Component Tree

```
main.tsx
ΓööΓöÇΓöÇ <UserProvider>                    UserContext: CurrentUser identity, loading gate
    ΓööΓöÇΓöÇ <ThemeProvider theme={theme}>  MUI theme with Seaboard tokens (see ┬º5.1 for authoritative theme)
        ΓööΓöÇΓöÇ <App>                     BrowserRouter, route config, Notification host
            Γö£ΓöÇΓöÇ <Notification>        Floating toast (success/error) ΓÇö lives outside routes
            ΓööΓöÇΓöÇ <AppShell>            Header + permanent left-side Drawer layout skeleton
                Γö£ΓöÇΓöÇ <Header>          MUI AppBar ΓÇö gradient, app title, user avatar/initials
                Γö£ΓöÇΓöÇ <LeftNav>         MUI Drawer (permanent, 240 px) ΓÇö two NavItems with badges
                Γöé   Γö£ΓöÇΓöÇ <NavItem label="Active Reports"   badge={activeCount}  icon={TaskAlt} />
                Γöé   ΓööΓöÇΓöÇ <NavItem label="Inactive Reports" badge={inactiveCount} icon={Archive} />
                ΓööΓöÇΓöÇ <Outlet>          React Router content slot
                    Γö£ΓöÇΓöÇ <ActiveReportsPage>         Route: /
                    Γöé   Γö£ΓöÇΓöÇ <SearchToolbar>         TextField + InputAdornment(Search), Add button
                    Γöé   Γö£ΓöÇΓöÇ <ReportsTable>          MUI Table ΓÇô sortable, filterable, stickyHeader
                    Γöé   Γöé   ΓööΓöÇΓöÇ <ReportRow>         Row: Report Name, Program Chip, USDA Cat,
                    Γöé   Γöé                           Frequency Chip, URL, Start Date, Added Date,
                    Γöé   Γöé                           Inactivate button (outlined red, size small)
                    Γöé   Γö£ΓöÇΓöÇ <BulkActionBar>         Appears when ΓëÑ1 checkbox selected
                    Γöé   Γö£ΓöÇΓöÇ <AddReportModal>        Multi-step Dialog (Step 1: Form / Step 2: Run)
                    Γöé   ΓööΓöÇΓöÇ <InactivateModal>       Destructive-confirm Dialog with reason + counter
                    ΓööΓöÇΓöÇ <InactiveReportsPage>       Route: /inactive
                        Γö£ΓöÇΓöÇ <SearchToolbar>         Search only ΓÇö no Add button
                        ΓööΓöÇΓöÇ <InactiveTable>         Read-only MUI Table ΓÇô Name, Program, USDA Cat,
                                                    Inactive Chip, Inactivated Date, By, Reason, Freq
```

**Shared / cross-cutting components** (in `src/components/`):

| Component | Responsibility |
|-----------|---------------|
| `AppShell.tsx` | Outer layout: AppBar + Drawer + `<Outlet>`. Reads `useCurrentUser()` for avatar initials. |
| `Notification.tsx` | MUI `Snackbar` + `Alert` at `top-right`. Receives `{ open, message, severity }` from `NotificationContext`. |
| `ProgramChip.tsx` | Reusable MUI `Chip` ΓÇö MPR (blue tint), MARS (green tint). Uses `variant="outlined"`. |
| `FrequencyChip.tsx` | Reusable MUI `Chip` ΓÇö neutral purple tint for frequency labels. |

---

### ΓÜí 1.2 State Management

| State | Location | Type | Contents |
|-------|----------|------|----------|
| Authenticated user | `UserContext` (React Context) | `CurrentUser \| null` | `displayName`, `email`, `initials` ΓÇö populated once at startup from `getSwaUser()` |
| Report counts (nav badges) | `ReportCountContext` (React Context) | `{ activeCount: number; inactiveCount: number }` | Updated after any add or inactivation mutation |
| Notification | `NotificationContext` (React Context) | `{ open: boolean; message: string; severity: 'success' \| 'error' }` | Consumed by `<Notification>`, exposed via `useNotification()` |
| Active reports list | Local `useState` in `ActiveReportsPage` | `UsdaReport[]` | Populated by `useReports()` hook on mount and after mutations |
| Search text | Local `useState` in `ActiveReportsPage` | `string` | Filters `ReportsTable` client-side (no round-trip for filter) |
| Sort config | Local `useState` in `ActiveReportsPage` | `{ column: keyof UsdaReport; direction: 'asc' \| 'desc' }` | Controls column sort order |
| Selected report (inactivate target) | Local `useState` in `ActiveReportsPage` | `UsdaReport \| null` | Controls `InactivateModal` open state |
| Checked row set (bulk) | Local `useState` in `ActiveReportsPage` | `Set<string>` (report IDs) | Drives `BulkActionBar` visibility and actions |
| Add report form values | Local `useState` in `AddReportModal` | `AddReportFormValues` | Form field values + field-level errors |
| Modal step | Local `useState` in `AddReportModal` | `1 \| 2` | Step 1 = form; Step 2 = run selection |
| Run option selection | Local `useState` in `AddReportModal` | `'runNow' \| 'scheduleNext' \| null` | Determines Fabric trigger call; Confirm disabled when `null` |
| Inactivation reason | Local `useState` in `InactivateModal` | `string` | Submitted as reason text; char counter derived from `.length` |
| Inactive reports list | Local `useState` in `InactiveReportsPage` | `InactiveReportView[]` | Populated by `useInactiveReports()` hook |

**Key rule:** User identity (UPN, display name) is **never** stored in component state for inclusion in request bodies. The backend extracts identity from the `X-MS-CLIENT-PRINCIPAL` header. Components read `useCurrentUser()` only for display purposes (avatar, header).

---

### ΓÜí 1.3 Route Structure

React Router v6 with `BrowserRouter`. Two routes, both gated by authentication at the SWA level before React even mounts.

```tsx
// App.tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<AppShell />}>
      <Route index element={<ActiveReportsPage />} />
      <Route path="inactive" element={<InactiveReportsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
</BrowserRouter>
```

**`staticwebapp.config.json` ΓÇö navigation fallback and auth redirect:**

```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/api/*",   "allowedRoles": ["anonymous"] },
    { "route": "/*",       "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 }
  },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/assets/*", "/*.ico", "/*.svg", "/*.png"]
  }
}
```

All unauthenticated hits to `/*` receive a `302 ΓåÆ /.auth/login/aad` response from SWA before the React bundle is served. `/api/*` routes appear in both `routes` (as `anonymous`) and `navigationFallback.exclude` to prevent SWA from rewriting API calls to `index.html`.

---

### ΓÜí 1.4 Auth Integration

**No MSAL. No `@azure/msal-browser`. No `@azure/msal-react`.** SWA Built-in Authentication is the only approved pattern per PLATFORM.md ┬º3.4 and ┬º9.1.

**`src/auth/swaAuth.ts`** ΓÇö three exported functions per `identity-auth/SKILL.md` template:

```typescript
// Returns the SWA client principal from /.auth/me, or null
export async function getSwaUser(): Promise<SwaUser | null>

// Maps SwaUser ΓåÆ CurrentUser (displayName, email, initials), or null if unauthenticated
export function toCurrentUser(swaUser: SwaUser | null): CurrentUser | null

// Navigates to /.auth/logout
export function logout(): void
```

**`src/auth/UserProvider.tsx`** ΓÇö wraps the entire app in `main.tsx`:

```tsx
// On mount: calls getSwaUser() ΓåÆ toCurrentUser()
// If null ΓåÆ window.location.href = '/.auth/login/aad' (never renders without a user)
// While loading ΓåÆ shows "AuthenticatingΓÇª" full-screen
// Sets UserContext.Provider with CurrentUser value
```

**`useCurrentUser()` hook** ΓÇö re-exported from `UserProvider.tsx`. Consumed by:
- `AppShell` ΓåÆ avatar initials and display name in the header
- `Header` ΓåÆ logout button triggers `logout()` from `swaAuth.ts`
- No other component reads user identity ΓÇö backend owns all identity for writes

**Cookie-based auth:** SWA injects authentication cookies automatically. `apiClient.ts` makes no changes to request headers ΓÇö the cookie flows through `fetch` transparently because `credentials: 'same-origin'` is the browser default for same-origin requests.

---

### ΓÜí 1.5 API Client Pattern

**`src/services/apiClient.ts`** ΓÇö typed native `fetch` wrapper. No Axios. No auth interceptors.

```typescript
export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, body);
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  get:    <T>(path: string)                    => request<T>(path),
  post:   <T>(path: string, body: unknown)     => request<T>(path, { method: 'POST',   body: JSON.stringify(body) }),
  delete: <T>(path: string)                    => request<T>(path, { method: 'DELETE' }),
};
```

**Usage pattern in hooks:**

```typescript
// src/hooks/useReports.ts
import { apiClient, ApiError } from '../services/apiClient';
import type { UsdaReport } from '../types/reports';

export function useReports() {
  const [reports, setReports] = useState<UsdaReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<UsdaReport[]>('/api/reports');
      setReports(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  return { reports, loading, error, refetch: fetchReports };
}
```

All `useReports`-family hooks (`useReports`, `useInactiveReports`) follow this same pattern. Mutations (`addReport`, `inactivateReport`) are exposed as async functions returned from the hook ΓÇö callers `await` them, catch `ApiError`, and dispatch to `NotificationContext`.

---

### ΓÜí 1.6 Form Architecture

#### AddReportModal ΓÇö Two-Step Dialog

**Step 1: Form**

State shape:

```typescript
export interface AddReportFormValues {
  reportName:    string;
  reportProgram: 'MPR' | 'MARS' | '';
  usdaCategory:  string;
  sourceUrl:     string;
  description:   string;
  frequency:     'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual' | '';
  dataStartDate: string; // YYYY-MM-DD
}

const initialFormValues: AddReportFormValues = {
  reportName: '', reportProgram: '', usdaCategory: '',
  sourceUrl: '', description: '', frequency: '', dataStartDate: '',
};
```

Validation (client-side, mirrors FluentValidation backend rules):

| Field | Rule |
|-------|------|
| `reportName` | Required, max 255 chars |
| `reportProgram` | Required, must be `MPR` or `MARS` |
| `usdaCategory` | Required, max 255 chars |
| `sourceUrl` | Required, must pass `URL` constructor (`new URL(value)`) without throwing, scheme must be `https` |
| `frequency` | Required, must be one of the five allowed values |
| `dataStartDate` | Required, must be a valid past or present date |

On "Save & Choose ΓåÆ" click: validate all fields. If any errors, set `fieldErrors` state and stop. If clean, call `POST /api/reports`, then transition step to `2`. The newly created `reportId` is stored in local state for use in Step 2.

> **Duplicate name:** A `409 Conflict` from the API on reportName uniqueness is caught by `apiClient` as an `ApiError(409, ...)` and displayed as an inline error on the `reportName` field.

**Step 2: Run Selection**

Two card-style selectors (custom `Card` with `selected` border toggle):
- **Run Now** ΓÇö icon `PlayCircle`, sets `runOption = 'runNow'`
- **Schedule with Next Run** ΓÇö icon `Schedule`, sets `runOption = 'scheduleNext'`

"Confirm & Close" button is disabled until `runOption !== null`. On confirm:
- If `runNow`: call `POST /api/reports/{id}/trigger` ΓåÆ capture Fabric run ID ΓåÆ show success notification with run ID appended ("Notebook triggered ΓÇö Job ID: `abc-123`"). If trigger fails, show error notification; **do not offer to retry from frontend** (fire-and-forget).
- If `scheduleNext`: close modal, show success notification ("Report added. Will be ingested on next scheduled run.").
- Either path: close modal ΓåÆ `refetch()` active reports ΓåÆ update `ReportCountContext`.

#### InactivateModal ΓÇö Reason + Character Counter

```typescript
const [reason, setReason] = useState('');
const charCount = reason.length;          // displayed as "n / 500"
const isValid   = charCount >= 10;        // counter turns green, Confirm enabled
```

MUI `Dialog` layout:
1. Report name in styled accent box
2. `Alert severity="warning"` ΓÇö "This action cannot be undone"
3. `TextField multiline` for reason, `inputProps={{ maxLength: 500 }}`
4. Right-aligned `FormHelperText` for counter ΓÇö `color: isValid ? 'success.main' : 'text.secondary'`
5. Actions: Cancel (text), Confirm Inactivation (contained, `color="error"`, disabled until `isValid`)

On confirm: call `POST /api/reports/{id}/inactivate` with `{ reason }`. On success: close modal ΓåÆ `refetch()` active + inactive reports ΓåÆ update both count badges ΓåÆ show success notification.

---

### ΓÜí 1.7 Bulk Action Bar

> **Note:** Bulk selection is not explicitly named in SPEC.md functional requirements. Confirm in-scope with Product Owner before implementing.

**Checkbox state:** `ActiveReportsPage` manages a `Set<string>` of selected report IDs.

`<BulkActionBar>` renders below the toolbar when `selectedIds.size > 0`:

```
[ {n} selected ]  [ Run Manually ]  [ Deactivate ]  [ Clear ]
```

**`bulkDeactivate()`** ΓÇö behavior varies by selection count:

| Count | Behavior |
|-------|----------|
| `=== 1` | Opens `<InactivateModal>` for the single selected report (standard reason-capture flow) |
| `>= 2` | Opens a `<BulkInactivateWarningDialog>` ΓÇö warns that inactivating {n} reports at once cannot be undone; requires a single shared reason (`minLength: 10`); confirms with "Inactivate All {n} Reports" (danger styled) |

---

### ΓÜí 1.8 Notification System

**`NotificationContext`** ΓÇö provides `showNotification(message, severity)` to any component:

```typescript
export const useNotification = () => useContext(NotificationContext);
// exposes: showNotification(message: string, severity: AlertSeverity): void
```

**`<Notification>` component** ΓÇö MUI `Snackbar` wrapping MUI `Alert`:

```tsx
<Snackbar
  open={open}
  autoHideDuration={5000}
  onClose={handleClose}
  anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
>
  <Alert
    severity={severity}
    variant="filled"
    onClose={handleClose}
    sx={{ minWidth: 300 }}
  >
    {message}
  </Alert>
</Snackbar>
```

- Auto-dismisses at **5 seconds** (`autoHideDuration={5000}`)
- Only one notification active at a time ΓÇö subsequent calls replace the current one

**Invocation patterns:**

```typescript
showNotification('Report added successfully.', 'success');
showNotification(`Notebook triggered ΓÇö Job ID: ${jobRunId}`, 'success');
showNotification('Report saved. Notebook trigger failed ΓÇö check logs.', 'warning');
showNotification('Report inactivated and removed from active sourcing.', 'success');
showNotification(err.message || 'An unexpected error occurred.', 'error');
```

---

### ΓÜí 1.9 Design System Integration

Authoritative MUI theme is defined in **`src/theme/theme.ts`** per Designer ┬º5.1. The Developer implements this file exactly as specified by Designer ΓÇö do not create a separate `seaboardTheme.ts`. See Section 5.1 for the full theme definition including correct hover colors (CN-2 fix: `#D45A27` on `containedPrimary` hover, not `#F0682E`).

**Lato font** ΓÇö loaded in `index.html` before the bundle:

```html
<link
  href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;600;700;900&display=swap"
  rel="stylesheet"
/>
```

**MUI Icon mapping** (from `@mui/icons-material`):

| Usage | Icon |
|-------|------|
| App logo | `AgricultureIcon` |
| Active Reports nav | `TaskAltIcon` |
| Inactive Reports nav | `ArchiveIcon` |
| Search | `SearchIcon` |
| Add Report CTA | `AddIcon` |
| Inactivate modal header | `WarningAmberIcon` |
| Confirm Inactivation button | `BlockIcon` |
| Run Now option | `PlayCircleIcon` |
| Schedule option | `ScheduleIcon` |
| Success notification | `CheckCircleIcon` |

---

## ΓÜí Developer ΓÇö Section 2: Backend Architecture

### ΓÜí 2.1 API Endpoints

All endpoints are under the `/api` prefix. All require authentication via `X-MS-CLIENT-PRINCIPAL` header. All endpoints decorated with `.RequireAuthorization()`.

| Method | Path | Auth | Request Body | Response | Status Codes |
|--------|------|------|-------------|----------|-------------|
| `GET` | `/api/reports` | Required | ΓÇö | `UsdaReport[]` | `200`, `401` |
| `GET` | `/api/reports/inactive` | Required | ΓÇö | `InactiveReportView[]` | `200`, `401` |
| `POST` | `/api/reports` | Required | `AddReportRequest` | `UsdaReport` (created) | `201`, `400`, `401`, `409` |
| `POST` | `/api/reports/{id}/inactivate` | Required | `InactivateReportRequest` | `204 No Content` | `204`, `400`, `401`, `404`, `409` |
| `POST` | `/api/reports/{id}/trigger` | Required | ΓÇö | `FabricTriggerResponse` | `200`, `401`, `404`, `502` |

**Response shapes:**

```csharp
record UsdaReportDto(
    Guid ReportId, string ReportName, string ReportProgram, string UsdaCategory,
    string SourceUrl, string? Description, string Frequency,
    DateOnly DataStartDate, string Status,
    DateTimeOffset AddedDate, string AddedByUpn, string AddedByDisplayName
);

record InactiveReportViewDto(
    Guid ReportId, string ReportName, string ReportProgram, string UsdaCategory,
    string Frequency, string SourceUrl,
    DateTimeOffset InactivatedDate, string InactivatedByUpn,
    string InactivatedByDisplayName, string Reason
);

record FabricTriggerResponse(bool Triggered, string? JobRunId, string? Error);
record ErrorResponse(string Error, string[]? Details = null);
```

**Minimal API route groups in `Program.cs`:**

```csharp
var reports = app.MapGroup("/api/reports").RequireAuthorization();
ReportsEndpoints.Map(reports);
InactivationsEndpoints.Map(reports);
```

---

### ΓÜí 2.2 Service Layer

#### `IReportService` / `ReportService`

```csharp
public interface IReportService
{
    Task<IEnumerable<UsdaReport>>         GetActiveReportsAsync(CancellationToken ct = default);
    Task<IEnumerable<InactiveReportView>> GetInactiveReportsAsync(CancellationToken ct = default);
    Task<UsdaReport>                      AddReportAsync(AddReportRequest request, UserIdentity user, CancellationToken ct = default);
    Task                                  InactivateReportAsync(Guid reportId, InactivateReportRequest request, UserIdentity user, CancellationToken ct = default);
}
```

`UserIdentity` is populated from the decoded `ClaimsPrincipal` ΓÇö never accepted from the request body:

```csharp
public record UserIdentity(string Upn, string DisplayName);

public static class ClaimsPrincipalExtensions
{
    public static UserIdentity ToUserIdentity(this ClaimsPrincipal user) => new(
        Upn:         user.FindFirstValue("preferred_username") ?? user.FindFirstValue(ClaimTypes.Email) ?? "",
        DisplayName: user.FindFirstValue(ClaimTypes.Name) ?? ""
    );
}
```

#### `IFabricService` / `FabricService`

```csharp
public interface IFabricService
{
    Task<FabricTriggerResult> TriggerNotebookAsync(Guid reportId, CancellationToken ct = default);
}

public record FabricTriggerResult(bool Success, string? JobRunId, string? ErrorMessage);
```

`FabricService` registered as a typed `HttpClient` via `AddHttpClient<IFabricService, FabricService>()`. Token acquisition uses `DefaultAzureCredential` with scope `https://api.fabric.microsoft.com/.default`. Workspace GUID and notebook item ID injected from `IConfiguration` (sourced from Key Vault in production).

---

### ΓÜí 2.3 Data Access

**EF Core 8 Code First.** All SQL access is via EF Core LINQ queries or parameterized raw SQL ΓÇö no string-concatenated SQL anywhere in the codebase.

```csharp
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<UsdaReport>         Reports       { get; set; }
    public DbSet<ReportInactivation> Inactivations { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
```

Entity configuration (`UsdaReportConfiguration.cs`):

```csharp
builder.ToTable("usda_reports");
builder.HasKey(e => e.ReportId);
builder.Property(e => e.ReportId).HasDefaultValueSql("NEWID()");
builder.Property(e => e.Status).HasMaxLength(20).HasDefaultValue("Active");
builder.HasIndex(e => e.ReportName)
       .IsUnique()
       .HasDatabaseName("IX_usda_reports_report_name");
// Case-insensitivity enforced by Azure SQL default collation (SQL_Latin1_General_CP1_CI_AS)
```

**Atomic inactivation** (SPEC F3.8, PLATFORM.md ┬º9.5):

```csharp
// ReportService.InactivateReportAsync
await using var tx = await _db.Database.BeginTransactionAsync(ct);
var report = await _db.Reports.FirstOrDefaultAsync(r => r.ReportId == reportId && r.Status == "Active", ct)
    ?? throw new ReportNotFoundException(reportId);

report.Status = "Inactive";
_db.Inactivations.Add(new ReportInactivation {
    InactivationId           = Guid.NewGuid(),
    ReportId                 = reportId,
    InactivatedDate          = DateTimeOffset.UtcNow,
    InactivatedByUpn         = user.Upn,
    InactivatedByDisplayName = user.DisplayName,
    Reason                   = request.Reason,
});
await _db.SaveChangesAsync(ct);   // single SaveChangesAsync ΓÇö both UPDATE and INSERT committed together
await tx.CommitAsync(ct);
```

---

### ΓÜí 2.4 Auth Middleware

**Production ΓÇö `SwaAuthHandler`:**

Decode flow:
1. Read `Request.Headers["X-MS-CLIENT-PRINCIPAL"]`
2. `Convert.FromBase64String(headerValue)` ΓåÆ `byte[]`
3. `Encoding.UTF8.GetString(bytes)` ΓåÆ JSON string
4. `JsonSerializer.Deserialize<ClientPrincipal>(json, caseInsensitiveOptions)`
5. Build `List<Claim>` from `userId`, `userDetails`, `claims[]`, and `userRoles[]`
6. Construct `ClaimsIdentity("SwaAuth")` ΓåÆ `ClaimsPrincipal` ΓåÆ `AuthenticationTicket`
7. If header absent: `AuthenticateResult.NoResult()` ΓåÆ 401
8. If parse fails: `AuthenticateResult.Fail(...)` ΓåÆ 401

**Development ΓÇö `DevAuthHandler`:** Auto-authenticates with a fixed dev identity for direct API calls on port 5296 (Swagger). SWA CLI on port 4280 handles real mock-login auth for browser development.

**Middleware registration in `Program.cs`:**

```csharp
if (builder.Environment.IsDevelopment())
    builder.Services.AddAuthentication("Dev")
           .AddScheme<AuthenticationSchemeOptions, DevAuthHandler>("Dev", null);
else
    builder.Services.AddAuthentication("SwaAuth")
           .AddScheme<AuthenticationSchemeOptions, SwaAuthHandler>("SwaAuth", null);

builder.Services.AddAuthorization();
app.UseAuthentication();
app.UseAuthorization();
```

---

### ΓÜí 2.5 Fabric REST API Integration

**Endpoint URL pattern:**

```
POST https://api.fabric.microsoft.com/v1/workspaces/{workspaceId}/items/{notebookItemId}/jobs/instances?jobType=RunNotebook
```

- `workspaceId` = `3432c18a-242c-4924-9a8d-4082c8a79b56` (from Key Vault key `Fabric:WorkspaceId`)
- `notebookItemId` = Fabric item GUID of `nb_usda_mpr_bronze_ingest` (from Key Vault key `Fabric:NotebookItemId`)

**Request payload:**

```json
{
  "configuration": {
    "parameters": {
      "report_id": {
        "value": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        "type": "string"
      }
    }
  }
}
```

**SSRF prevention:** Fabric URL components (workspace GUID, notebook item ID) come exclusively from Key Vault configuration. The `{id}` route parameter is validated as a `Guid` at route binding ΓÇö no user-supplied URL strings are ever used to construct the Fabric request.

**Non-blocking error handling:** A Fabric trigger failure returns a `502` from `/api/reports/{id}/trigger` with `{ "triggered": false, "error": "..." }`. Report save is **never** rolled back due to a Fabric failure.

---

### ΓÜí 2.6 Input Validation

**`AddReportRequestValidator` (FluentValidation):**

```csharp
public class AddReportRequestValidator : AbstractValidator<AddReportRequest>
{
    private static readonly string[] ValidPrograms    = ["MPR", "MARS"];
    private static readonly string[] ValidFrequencies = ["Daily", "Weekly", "Monthly", "Quarterly", "Annual"];

    public AddReportRequestValidator()
    {
        RuleFor(x => x.ReportName).NotEmpty().MaximumLength(255);
        RuleFor(x => x.ReportProgram)
            .NotEmpty()
            .Must(p => ValidPrograms.Contains(p, StringComparer.OrdinalIgnoreCase))
            .WithMessage("Report program must be MPR or MARS.");
        RuleFor(x => x.UsdaCategory).NotEmpty().MaximumLength(255);
        RuleFor(x => x.SourceUrl)
            .NotEmpty().MaximumLength(2000)
            .Must(url => Uri.TryCreate(url, UriKind.Absolute, out var uri)
                         && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
            .WithMessage("Source URL must be a valid absolute URL starting with https:// or http://.");
        RuleFor(x => x.Frequency)
            .NotEmpty()
            .Must(f => ValidFrequencies.Contains(f, StringComparer.OrdinalIgnoreCase))
            .WithMessage($"Frequency must be one of: {string.Join(", ", ValidFrequencies)}.");
        RuleFor(x => x.DataStartDate).NotEmpty();
    }
}
```

**`InactivateReportRequestValidator`:**

```csharp
public class InactivateReportRequestValidator : AbstractValidator<InactivateReportRequest>
{
    public InactivateReportRequestValidator()
    {
        RuleFor(x => x.Reason).NotEmpty().MinimumLength(10).MaximumLength(500)
            .WithMessage("Reason must be at least 10 characters.");
    }
}
```

---

### ΓÜí 2.7 Error Handling

**Global exception middleware:**

```csharp
app.UseExceptionHandler(errorApp => errorApp.Run(async context =>
{
    var feature = context.Features.Get<IExceptionHandlerFeature>();
    var ex = feature?.Error;
    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();

    (int status, string message, string[]? details) = ex switch
    {
        ValidationException ve =>
            (400, "Validation failed", ve.Errors.Select(e => e.ErrorMessage).ToArray()),
        ReportNotFoundException =>
            (404, "Report not found.", null),
        DuplicateReportNameException =>
            (409, "A report with this name already exists.", null),
        UnauthorizedAccessException =>
            (401, "Authentication required.", null),
        _ => (500, "An unexpected error occurred.", null)
    };

    logger.LogError(ex, "Request failed with status {Status}: {Message}", status, message);
    context.Response.StatusCode  = status;
    context.Response.ContentType = "application/json";
    await context.Response.WriteAsJsonAsync(new ErrorResponse(message, details));
}));
```

Stack traces are **never** written to the HTTP response. Full exception captured via `ILogger` + Application Insights.

---

### ΓÜí 2.8 Local Dev Setup

**Three-process stack** (each in its own terminal):

| Process | Port | Command | Purpose |
|---------|------|---------|---------|
| .NET API | `5296` | `dotnet run --launch-profile http` (from `api/`) | REST API ΓÇö Swagger UI at `http://localhost:5296/swagger` |
| Vite Dev Server | `5173` | `npm run dev` (from `web/`) | React SPA with HMR |
| SWA CLI | `4280` | `npm run swa` (from `web/`) | Auth emulation + proxy |

**Users open `http://localhost:4280` only.** SWA CLI proxies all frontend requests to Vite (5173) and all `/api/*` requests to the .NET API (5296).

**`package.json` swa script:**

```json
{
  "scripts": {
    "dev":   "vite",
    "swa":   "swa start http://localhost:5173 --api-devserver-url http://localhost:5296",
    "build": "tsc && vite build"
  }
}
```

**CORS configuration ΓÇö explicit allowlisting only. `AllowAnyOrigin()` is prohibited:**

```csharp
builder.Services.AddCors(options =>
{
    var allowedOrigins = builder.Configuration
        .GetSection("AllowedOrigins")
        .Get<string[]>() ?? [];

    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials());
});
```

Production `AllowedOrigins` contains only the deployed SWA URL, sourced from Key Vault.

---

## ΓÜí Developer ΓÇö Section 3: Data Model Implementation

### ΓÜí 3.1 EF Core Entity Classes

```csharp
// api/Models/UsdaReport.cs
[Table("usda_reports")]
public class UsdaReport
{
    [Key] public Guid ReportId { get; set; }
    [Required, MaxLength(255)] public string ReportName { get; set; } = "";
    [Required, MaxLength(50)]  public string ReportProgram { get; set; } = ""; // "MPR" | "MARS"
    [Required, MaxLength(255)] public string UsdaCategory { get; set; } = "";
    [Required, MaxLength(2000)] public string SourceUrl { get; set; } = "";
    public string? Description { get; set; }
    [Required, MaxLength(50)]  public string Frequency { get; set; } = "";
    [Required] public DateOnly DataStartDate { get; set; }
    [Required, MaxLength(20)]  public string Status { get; set; } = "Active"; // "Active" | "Inactive"
    [Required] public DateTimeOffset AddedDate { get; set; }
    [Required, MaxLength(255)]  public string AddedByUpn { get; set; } = "";
    [Required, MaxLength(255)]  public string AddedByDisplayName { get; set; } = "";
    public ICollection<ReportInactivation> Inactivations { get; set; } = [];
}

// api/Models/ReportInactivation.cs
[Table("usda_report_inactivations")]
public class ReportInactivation
{
    [Key] public Guid InactivationId { get; set; }
    [Required] public Guid ReportId { get; set; }
    [Required] public DateTimeOffset InactivatedDate { get; set; }
    [Required, MaxLength(255)] public string InactivatedByUpn { get; set; } = "";
    [Required, MaxLength(255)] public string InactivatedByDisplayName { get; set; } = "";
    [Required] public string Reason { get; set; } = "";
    [ForeignKey(nameof(ReportId))] public UsdaReport Report { get; set; } = null!;
}
```

**Entity configurations (`api/Data/Configurations/`):**

```csharp
// UsdaReportConfiguration.cs
builder.HasKey(e => e.ReportId);
builder.Property(e => e.ReportId).HasDefaultValueSql("NEWID()");
builder.Property(e => e.AddedDate).HasDefaultValueSql("SYSUTCDATETIME()");
builder.Property(e => e.Status).HasDefaultValue("Active");
builder.HasIndex(e => e.ReportName)
       .IsUnique()
       .HasDatabaseName("IX_usda_reports_report_name");

// ReportInactivationConfiguration.cs
builder.HasKey(e => e.InactivationId);
builder.Property(e => e.InactivationId).HasDefaultValueSql("NEWID()");
builder.Property(e => e.InactivatedDate).HasDefaultValueSql("SYSUTCDATETIME()");
builder.HasOne(e => e.Report)
       .WithMany(r => r.Inactivations)
       .HasForeignKey(e => e.ReportId)
       .OnDelete(DeleteBehavior.Restrict); // never cascade-delete inactivations
```

---

### ΓÜí 3.2 Migration Strategy

**EF Core Code First migrations** ΓÇö generated locally, committed to source control under `api/Data/Migrations/`.

```bash
# From api/ folder
dotnet ef migrations add InitialSchema --output-dir Data/Migrations
dotnet ef database update
```

**Initial migration (`InitialSchema`)** creates:
1. `usda_reports` table with all columns, PK, and unique index on `report_name`
2. `usda_report_inactivations` table with all columns, PK, and FK to `usda_reports.report_id` (RESTRICT on delete)

**Case-insensitive uniqueness:** Azure SQL's default collation (`SQL_Latin1_General_CP1_CI_AS`) enforces case-insensitive uniqueness. `DuplicateReportNameException` is thrown by `ReportService` when `DbUpdateException` contains a unique-constraint violation.

**Migrations applied via CI/CD** ΓÇö `dotnet ef database update` as a pre-deploy step, not at app startup.

---

### ΓÜí 3.3 Seed Data

13 existing MPR reports must be migrated from `wh_analytics_operational.usda_mpr_reports` before app go-live.

**Approach:** One-time SQL script at `api/Data/Seeds/seed_initial_reports.sql` ΓÇö executed by Platform Engineer or Data Engineer. **Not part of EF Core migrations. Not executed at app startup.**

```sql
SET XACT_ABORT ON;
BEGIN TRANSACTION;

INSERT INTO usda_reports (
    report_id, report_name, report_program, usda_category, source_url,
    description, frequency, data_start_date, status,
    added_date, added_by_upn, added_by_display_name
)
VALUES
    (NEWID(), 'Cattle Slaughter ΓÇö Weekly', 'MPR', 'Meat & Livestock',
     'https://mpr.datamart.ams.usda.gov/...', NULL, 'Weekly', '2020-01-01',
     'Active', SYSUTCDATETIME(), 'migration@seaboardfoods.com', 'Data Migration'),
    -- ... 12 more rows ...
;

COMMIT;
```

---

## ΓÜí Developer ΓÇö Section 4: Implementation Sequence

| Task | Name | Depends On | Notes |
|------|------|-----------|-------|
| **D1** | Scaffold project structure | ΓÇö | Create `source/usda-report-managment/web/` and `api/` folders. Initialize React + Vite + TS. Create .NET 8 Minimal API. Add `staticwebapp.config.json`. |
| **D2** | SWA auth utilities | D1 | `swaAuth.ts`, `UserProvider.tsx`, `useCurrentUser()` hook. `NotificationContext.tsx`. |
| **D3** | Backend project wiring | D1 | `Program.cs` skeleton ΓÇö DI registrations, middleware pipeline order, Swashbuckle, CORS policy. `appsettings.json`, `appsettings.Development.json`. |
| **D4** | EF Core entities + `AppDbContext` | D3 | `UsdaReport.cs`, `ReportInactivation.cs`, entity configurations, `AppDbContext.cs`. Register `AddDbContext`. |
| **D5** | Initial EF Core migration | D4 | `dotnet ef migrations add InitialSchema`. Verify SQL. `dotnet ef database update` against local dev DB. |
| **D6** | Auth middleware | D3 | `SwaAuthHandler`, `DevAuthHandler`, `ClaimsPrincipalExtensions.ToUserIdentity()`. Registered in `Program.cs` per environment. |
| **D7** | `IReportService` / `ReportService` | D4, D6 | All CRUD + inactivation logic. Atomic transaction. `DbUpdateException` ΓåÆ `DuplicateReportNameException` mapping. |
| **D8** | FluentValidation validators | D3 | `AddReportRequestValidator`, `InactivateReportRequestValidator`. Register validators. |
| **D9** | Global exception middleware | D3 | Maps all domain exceptions to structured `ErrorResponse`. No stack traces in HTTP responses. |
| **D10** | API endpoints | D7, D8, D9 | `ReportsEndpoints.cs`, `InactivationsEndpoints.cs`. Wire `.RequireAuthorization()`. |
| **D11** | MUI theme + design tokens | D1 | `src/theme/theme.ts` (authoritative Designer-specified file, ┬º5.1). Lato font in `index.html`. Wrap in `<ThemeProvider>`. |
| **D12** | TypeScript types | D1 | `src/types/reports.ts` ΓÇö `UsdaReport`, `InactiveReportView`, `AddReportFormValues`, `AddReportPayload`, `InactivateReportPayload`. |
| **D13** | `apiClient.ts` | D1, D2 | Typed `fetch` wrapper with `ApiError`. No auth headers ΓÇö SWA cookie auth. |
| **D14** | `useReports` / `useInactiveReports` hooks | D12, D13 | Data fetching + mutation hooks. `refetch()` callback pattern. |
| **D15** | `AppShell.tsx` (layout, header, nav) | D2, D11 | Permanent Drawer, AppBar gradient, nav items with badge counts, user avatar. |
| **D16** | `ActiveReportsPage` + `ReportsTable` | D14, D15 | Table with sortable columns, search filter, program/frequency chips, Inactivate buttons. |
| **D17** | `AddReportModal` ΓÇö Step 1 (form) | D13, D16 | Field validation, inline errors, URL validation, `POST /api/reports`. On `201`: store `reportId`, advance to Step 2. `409` ΓåÆ inline duplicate name error. |
| **D18** | `AddReportModal` ΓÇö Step 2 (run selector) | D17 | Card selector UI, `runOption` state, Confirm disabled until selection. Calls `POST /api/reports/{id}/trigger` if `runNow`. ΓÜá∩╕Å **Blocked on P2 for live path; implement against mocked `IFabricService` until P2 confirmed.** |
| **D19** | `InactivateModal` | D13, D16 | Reason textarea, char counter, Confirm disabled until `charCount >= 10`. Atomic inactivation call. |
| **D20** | `BulkActionBar` + `BulkInactivateWarningDialog` | D16, D19 | ΓÜá∩╕Å **Confirm in-scope with Product Owner before implementing.** |
| **D21** | `InactiveReportsPage` + `InactiveTable` | D14, D15 | Read-only table. No Add button, no Actions column. |
| **D22** | `Notification.tsx` + `NotificationContext` | D2, D11 | Snackbar + Alert, `showNotification()`, auto-dismiss at 5 s. |
| **D23** | Seed data script | D5 | `api/Data/Seeds/seed_initial_reports.sql` ΓÇö 13 MPR rows. Post-deploy execution. |
| **D-FAB** | `IFabricService` / `FabricService` | D10 | Fabric REST API typed `HttpClient`. `DefaultAzureCredential`. Non-blocking error handling. ΓÜá∩╕Å **Blocked on P2 for live wiring.** |

**Parallel tracks post D1ΓÇôD3:**
- **Track A (Backend):** D4 ΓåÆ D5 ΓåÆ D6 ΓåÆ D7 ΓåÆ D8 ΓåÆ D9 ΓåÆ D10 ΓåÆ D23 ΓåÆ D-FAB
- **Track B (Frontend Core):** D2 ΓåÆ D11 ΓåÆ D12 ΓåÆ D13 ΓåÆ D14 ΓåÆ D15 ΓåÆ D22
- **Track C (Frontend Features):** D16 ΓåÆ D17 ΓåÆ D18 ΓåÆ D19 ΓåÆ D20 ΓåÆ D21 *(starts after Track B reaches D15)*

---

## ≡ƒÄ¿ Designer ΓÇö Section 5: Design System Implementation Plan

> **Author:** ≡ƒÄ¿ Designer
> **Design System:** Seaboard Foods UI/UX v1.0 (Feb 2026)
> **Reference Prototype:** `deliverables/usda-report-management/prototype/index.html`
> **MUI Version:** v6
> **Accessibility Target:** WCAG 2.1 AA

---

### ≡ƒÄ¿ 5.1 MUI Theme Configuration

**Authoritative file: `src/theme/theme.ts`** ΓÇö all components reference this theme. No raw hex values in component files. All overrides reference `theme.palette.*` or design tokens defined here.

```ts
// src/theme/theme.ts
import { createTheme, alpha } from '@mui/material/styles';

const BLUE       = '#02519B';
const BLUE_DARK  = '#013d76';
const ORANGE     = '#F0682E';
const ORANGE_DARK = '#D45A27'; // Accessible hover color (4.6:1 on white ΓÇö CN-2 fix)
const PAGE_BG    = '#F6F6F6';
const CARD_BG    = '#F3F9FF';
const HEADER_BG  = '#F7FAFF';
const BODY_TEXT  = '#35353A';
const STROKE     = '#E3E3E3';
const SUCCESS    = '#4CAF50';
const WARNING    = '#FF9800';
const ERROR      = '#F44336';
const INFO       = '#2196F3';

export const theme = createTheme({
  palette: {
    primary:    { main: BLUE, dark: BLUE_DARK, contrastText: '#FFFFFF' },
    secondary:  { main: ORANGE, contrastText: '#FFFFFF' },
    background: { default: PAGE_BG, paper: CARD_BG },
    text:       { primary: BODY_TEXT, secondary: '#6B6B6F', disabled: '#9E9E9E' },
    divider: STROKE,
    success: { main: SUCCESS },
    warning: { main: WARNING },
    error:   { main: ERROR   },
    info:    { main: INFO    },
  },

  typography: {
    fontFamily: "'Lato', sans-serif",
    htmlFontSize: 16,
    h4: { fontSize: '1.375rem', fontWeight: 900, letterSpacing: '-0.02em', color: '#000000' },
    h5: { fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.01em', color: '#000000' },
    h6: { fontSize: '0.9375rem', fontWeight: 700, color: '#000000' },
    subtitle1: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.6, color: BODY_TEXT },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 600, color: BODY_TEXT },
    body1: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.7, color: BODY_TEXT },
    body2: { fontSize: '0.8125rem', fontWeight: 400, lineHeight: 1.6, color: BODY_TEXT },
    caption: { fontSize: '0.75rem', fontWeight: 400, color: '#6B6B6F' },
    button: { fontSize: '0.875rem', fontWeight: 700, textTransform: 'none', letterSpacing: '0.01em' },
    overline: { fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' },
  },

  shape: { borderRadius: 8 },

  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 6, height: 36, padding: '0 16px',
          '&:focus-visible': { outline: `3px solid ${ORANGE}`, outlineOffset: 2 },
        },
        containedPrimary: {
          backgroundColor: BLUE,
          '&:hover': {
            backgroundColor: ORANGE_DARK, // #D45A27 ΓÇö 4.6:1 contrast on white text at 14px bold
            boxShadow: `0 4px 12px ${alpha(ORANGE, 0.35)}`,
          },
          '&.Mui-disabled': { backgroundColor: alpha(BLUE, 0.38), color: '#FFFFFF', opacity: 0.5 },
        },
        outlinedPrimary: {
          borderColor: BLUE, color: BLUE,
          '&:hover': { backgroundColor: alpha(BLUE, 0.06), borderColor: BLUE },
        },
        outlinedError: {
          borderColor: ERROR, color: ERROR,
          '&:hover': { backgroundColor: alpha(ERROR, 0.06) },
        },
        containedError: {
          backgroundColor: ERROR,
          '&:hover': { backgroundColor: '#D32F2F', boxShadow: `0 4px 12px ${alpha(ERROR, 0.35)}` },
        },
        sizeSmall: { height: 30, padding: '0 12px', fontSize: '0.8125rem' },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 20, fontFamily: "'Lato', sans-serif", fontWeight: 600,
          fontSize: '0.75rem', height: 24,
          '&:focus-visible': { outline: `3px solid ${ORANGE}`, outlineOffset: 2 },
        },
        sizeSmall: { height: 20, fontSize: '0.6875rem' },
      },
    },

    MuiTextField: {
      defaultProps: { size: 'small', variant: 'outlined' },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 6, backgroundColor: '#FFFFFF', transition: 'box-shadow 200ms',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: BLUE },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: BLUE, borderWidth: 2 },
            '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(BLUE, 0.15)}` },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: ERROR, borderWidth: 2 },
            '&.Mui-error': { boxShadow: `0 0 0 3px ${alpha(ERROR, 0.12)}` },
          },
          '& .MuiInputLabel-root.Mui-focused': { color: BLUE },
          '& .MuiInputLabel-root.Mui-error': { color: ERROR },
        },
      },
    },

    MuiDialog: {
      defaultProps: { maxWidth: 'sm', fullWidth: true },
      styleOverrides: { paper: { borderRadius: 12, backgroundImage: 'none' } },
    },

    MuiSnackbar: {
      defaultProps: { anchorOrigin: { vertical: 'top', horizontal: 'right' }, autoHideDuration: 5000 },
    },

    MuiTable:    { defaultProps: { stickyHeader: true } },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            backgroundColor: HEADER_BG, fontWeight: 700, fontSize: '0.8125rem',
            color: BODY_TEXT, borderBottom: `2px solid ${STROKE}`, padding: '10px 14px',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color 150ms',
          '&:hover': { backgroundColor: alpha(BLUE, 0.04) },
          '&.Mui-selected': { backgroundColor: alpha(BLUE, 0.08) },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { fontSize: '0.8125rem', color: BODY_TEXT, borderBottom: `1px solid ${STROKE}`, padding: '10px 14px' },
      },
    },

    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: CARD_BG, borderRight: `1px solid ${STROKE}`, boxShadow: '1px 0 6px rgba(2,81,155,0.06)' },
      },
    },

    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          background: `linear-gradient(135deg, ${BLUE_DARK} 0%, ${BLUE} 100%)`,
          boxShadow: '0 2px 8px rgba(1,61,118,0.25)', zIndex: 1300,
        },
      },
    },

    MuiBackdrop: {
      styleOverrides: { root: { backdropFilter: 'blur(4px)', backgroundColor: 'rgba(1,34,68,0.4)' } },
    },

    MuiTooltip: {
      defaultProps: { arrow: true, placement: 'top' },
      styleOverrides: {
        tooltip: { backgroundColor: '#1A1A2E', fontSize: '0.75rem', fontFamily: "'Lato', sans-serif", borderRadius: 4 },
        arrow:   { color: '#1A1A2E' },
      },
    },
  },
});
```

---

### ≡ƒÄ¿ 5.2 Component Design Specifications

#### ≡ƒÄ¿ 5.2.1 AppShell / AppBar

| Property | Value |
|----------|-------|
| Height | 56px (all breakpoints) |
| Background | `linear-gradient(135deg, #013d76 0%, #02519B 100%)` |
| Position | `fixed`, full-width, `z-index: 1300` |
| Logo zone | Left ΓÇö `AgricultureIcon` (24px, white) + app title typography |
| Title typography | `font-size: 1rem`, `font-weight: 700`, `color: #FFFFFF` |
| Subtitle | `font-size: 0.75rem`, `color: rgba(255,255,255,0.75)`, uppercase |
| Right zone | User avatar chip (initials) + display name |
| Avatar chip | 32├ù32px circle, `background: rgba(255,255,255,0.15)`, `border: 1.5px solid rgba(255,255,255,0.6)` |

ARIA: `<AppBar component="header" role="banner">`, user button `aria-label="User account ΓÇö [name]. Click to sign out."`

---

#### ≡ƒÄ¿ 5.2.2 LeftNav Drawer

| Property | Value |
|----------|-------|
| Variant | `permanent` |
| Width ΓÇö 1920├ù1080 | 240px |
| Width ΓÇö 1366├ù768 | 220px |
| Background | `#F3F9FF` |
| Top offset | 56px (below fixed AppBar) |

ARIA: `<Drawer component="nav" aria-label="Report catalog navigation">`

---

#### ≡ƒÄ¿ 5.2.3 NavItem (ListItemButton)

| State | Background | Text / Icon Color | Font Weight |
|-------|-----------|-------------------|-------------|
| Default | transparent | `#35353A` | 600 |
| Hover | `rgba(2,81,155,0.07)` | `#35353A` | 600 |
| Active (selected) | `rgba(2,81,155,0.12)` | `#02519B` | 700 |
| Focus-visible | `outline: 3px solid #F0682E; outline-offset: -2px` | ΓÇö | ΓÇö |

Badge: `background: #02519B`, `color: #FFFFFF`, pill shape, right-aligned.

---

#### ≡ƒÄ¿ 5.2.4 ReportRow (TableRow)

| State | Background |
|-------|-----------|
| Default | `#FFFFFF` |
| Hover | `rgba(2,81,155,0.04)` |
| Selected (bulk) | `rgba(2,81,155,0.08)` |

Inactivate cell: right-aligned, `width: 120px`. Button: `variant="outlined"` `color="error"` `size="small"` `startIcon={<BlockIcon />}`.

---

#### ≡ƒÄ¿ 5.2.5 ProgramChip (MPR / MARS)

| Property | MPR | MARS |
|----------|-----|------|
| Background | `rgba(33,150,243,0.10)` | `rgba(76,175,80,0.10)` |
| Border color | `rgba(33,150,243,0.50)` | `rgba(76,175,80,0.50)` |
| Text color | `#0D62A8` | `#2E7D32` |
| Contrast | 5.8:1 Γ£à | 5.1:1 Γ£à |

---

#### ≡ƒÄ¿ 5.2.6 FrequencyChip

Background `rgba(103,58,183,0.10)`, border `rgba(103,58,183,0.40)`, text `#4A148C` (7.1:1 Γ£à). Display abbreviated: DailyΓåÆDy, WeeklyΓåÆWk, MonthlyΓåÆMo, QuarterlyΓåÆQtr, AnnualΓåÆYr. Full label in `aria-label`.

---

#### ≡ƒÄ¿ 5.2.7 InactiveStatusChip

Background `rgba(244,67,54,0.08)`, border `rgba(244,67,54,0.40)`, text `#B71C1C` (5.1:1 Γ£à). Label: "Inactive".

---

#### ≡ƒÄ¿ 5.2.8 BulkActionBar

Position: below toolbar, above table. Background `rgba(2,81,155,0.06)`. Height animates `0px ΓåÆ 44px` at `200ms ease` when selection changes from 0 to 1+. ARIA: `role="toolbar" aria-label="Bulk actions"`.

---

#### ≡ƒÄ¿ 5.2.9 AddReportModal ΓÇö Step 1 (Form)

Container: `Dialog maxWidth="sm" fullWidth`. Entry: `Slide` transition direction="up".

**Form field layout (2-column grid):**
```
Row 1: Report Name                          [full width]
Row 2: Report Program [50%] | USDA Category [50%]
Row 3: Source URL                           [full width]
Row 4: Frequency [50%]      | Data Start Date [50%]
Row 5: Description (optional)               [full width]
```

Dialog actions: Cancel (text) | "Save & Choose ΓåÆ" (contained primary, loading spinner when submitting).

ARIA: `aria-labelledby="add-report-title"`, error fields `aria-describedby` + `role="alert"` on `FormHelperText`.

---

#### ≡ƒÄ¿ 5.2.10 AddReportModal ΓÇö Step 2 (Run Option Cards)

Two selectable cards side-by-side:

| Card State | Border | Background | Box Shadow |
|------------|--------|-----------|-----------|
| Default | `1.5px solid #E3E3E3` | `#FFFFFF` | `0 1px 3px rgba(2,81,155,0.08)` |
| Hover | `1.5px solid rgba(2,81,155,0.40)` | `#FFFFFF` | `0 4px 12px rgba(2,81,155,0.14)` + `translateY(-2px)` |
| Selected | `2px solid #02519B` | `rgba(2,81,155,0.06)` | `0 4px 12px rgba(2,81,155,0.20)` |

ARIA: `role="radiogroup"`, cards are `role="radio"` with `aria-checked`. "Confirm & Close" disabled until an option is selected.

---

#### ≡ƒÄ¿ 5.2.11 InactivateModal

DialogTitle: `WarningAmberIcon` (error color) + "Inactivate Report". Report name in accent box (blue left border). Warning `Alert severity="warning"`. Reason `TextField multiline minRows={3}` with `maxLength: 500`. Character counter right-aligned ΓÇö turns `#4CAF50` at ΓëÑ10 chars. Confirm button `variant="contained" color="error"` disabled until `reason.length >= 10`.

---

#### ≡ƒÄ¿ 5.2.12 InactiveReportsTable

Same as active table structure with: no Add button, no Actions column. Additional columns: Inactivated By (name + UPN stacked), Inactivation Date, Reason (truncated with Tooltip). Page subtitle: "Permanent audit log ΓÇó Read-only view" (`color: #6B6B6F`, italic).

---

### ≡ƒÄ¿ 5.3 Color Token Mapping

| MUI Palette Key | Hex | Usage Rule |
|----------------|-----|-----------|
| `primary.main` | `#02519B` | CTAs, active nav, focused inputs, badge backgrounds |
| `primary.dark` | `#013d76` | AppBar gradient start; dark surfaces |
| `secondary.main` | `#F0682E` | Focus-visible rings, keyboard nav only. **Never** as background or data-surface fill |
| `background.default` | `#F6F6F6` | `<body>`, main content area |
| `background.paper` | `#F3F9FF` | Paper, Card, Dialog, Drawer backgrounds |
| `text.primary` | `#35353A` | All body copy, table data, form values |
| `text.secondary` | `#6B6B6F` | Captions, helper text, subtitles (4.6:1 on `#F6F6F6` Γ£à) |
| `divider` | `#E3E3E3` | Table borders, dialog dividers, drawer border |
| `success.main` | `#4CAF50` | Success notifications, char counter ΓëÑ10 |
| `warning.main` | `#FF9800` | Warning alert borders |
| `error.main` | `#F44336` | Error notifications, validation, Inactivate button |

**Rules:** Raw hex values must not appear in component files ΓÇö always use `theme.palette.*`. Status colors must always be paired with an icon (WCAG 1.4.1 ΓÇö no color-only state).

---

### ≡ƒÄ¿ 5.4 Typography Implementation

**Font loading in `index.html` `<head>` ΓÇö before MUI stylesheet:**

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;600;700;900&display=swap" rel="stylesheet">
```

CSP note: `staticwebapp.config.json` must include `https://fonts.googleapis.com https://fonts.gstatic.com` in `font-src` and `style-src`.

**MUI Type Scale ΓåÆ Usage:**

| MUI Variant | Size | Weight | Usage |
|------------|------|--------|-------|
| `h4` | 22px | 900 | Page titles: "Active Reports", "Inactive Reports" |
| `h5` | 18px | 700 | Modal titles, section headings |
| `body1` | 14px | 400 | Table cell data, form values, notifications |
| `body2` | 13px | 400 | Secondary data, helper text |
| `caption` | 12px | 400 | Dates, character counters, UPN in audit table |
| `button` | 14px | 700 | All MUI Button labels |
| `overline` | 11px | 700 | Nav section delimiters ("NAVIGATION", "REPORT DETAILS") |

---

### ≡ƒÄ¿ 5.5 WCAG 2.1 AA Compliance Plan

#### ≡ƒÄ¿ 5.5.1 Per-Component Contrast Checks

| Component | Ratio | Pass |
|-----------|-------|------|
| Body text on page bg | 8.8:1 | Γ£à |
| Primary button text | 8.6:1 | Γ£à |
| Primary button text (hover ΓÇö `#D45A27`) | 4.6:1 | Γ£à |
| Nav item text (selected, `#02519B` on `#E5EEF5`) | 5.7:1 | Γ£à |
| Secondary text / captions | 4.6:1 | Γ£à (minimum ΓÇö do not go lighter) |
| Warning banner text (`#7A4800` on `#FFF8EF`) | 4.8:1 | Γ£à |
| MPR chip text | 5.8:1 | Γ£à |
| MARS chip text | 5.1:1 | Γ£à |
| Frequency chip text | 7.1:1 | Γ£à |
| Inactive chip text | 5.1:1 | Γ£à |
| AppBar subtitle (`rgba(255,255,255,0.75)` on `#013d76`) | 4.6:1 | Γ£à |

#### ≡ƒÄ¿ 5.5.2 Focus Indicator Requirements

All interactive elements must show focus ring when navigated via keyboard:

```css
/* src/index.css ΓÇö global override */
:focus-visible {
  outline: 3px solid #F0682E !important;
  outline-offset: 2px;
  border-radius: 4px;
}
```

`:focus` must **never** be suppressed with `outline: none` without a custom replacement.

#### ≡ƒÄ¿ 5.5.3 Form Error Accessibility

```jsx
// Required pattern for ALL form fields with errors
<TextField id={fieldId} inputProps={{ 'aria-describedby': hasError ? errorId : undefined, 'aria-invalid': hasError }} error={hasError} />
{hasError && (
  <FormHelperText id={errorId} error role="alert" aria-live="polite">
    <ErrorOutlineIcon sx={{ fontSize: 14, mr: 0.5, verticalAlign: 'middle' }} />
    {errorMessage}
  </FormHelperText>
)}
```

Error state must communicate via **text + icon + border color** ΓÇö never color alone (WCAG 1.4.1).

#### ≡ƒÄ¿ 5.5.4 Modal Focus Management

- On open: focus moves to first interactive element
- On close: focus returns to the triggering element

```jsx
const addButtonRef = useRef<HTMLButtonElement>(null);
<Button ref={addButtonRef} onClick={() => setOpen(true)}>+ Add Report</Button>
<Dialog onClose={() => { setOpen(false); addButtonRef.current?.focus(); }}>
```

#### ≡ƒÄ¿ 5.5.5 Table Accessibility

```jsx
<Table aria-label="Active USDA reports" aria-rowcount={reports.length}>
  <TableHead>
    <TableRow>
      <TableCell component="th" scope="col">
        <TableSortLabel active={orderBy === 'name'} direction={order} aria-label="Sort by report name">
          Report Name
        </TableSortLabel>
      </TableCell>
```

`scope="col"` on every `<th>`. Sort buttons include `aria-label` stating current direction.

#### ≡ƒÄ¿ 5.5.6 Notification Accessibility

```jsx
<Alert role="alert" aria-live="assertive" aria-atomic="true"
  action={<IconButton size="small" aria-label="Dismiss notification"><CloseIcon /></IconButton>}>
  {message}
</Alert>
```

---

## ≡ƒÅù∩╕Å Platform Engineer ΓÇö Section 6: Infrastructure Plan

### ≡ƒÅù∩╕Å 6.1 Resource Inventory

| Resource | SKU / Tier | Environment | Rationale |
|----------|-----------|-------------|-----------|
| Azure Static Web Apps | **Standard** | dev, prod | Standard SKU is mandatory ΓÇö Free SKU does not support linked App Service backends. Also enables custom domains, staging environments, and custom auth configuration. |
| Azure App Service Plan | **B2 (Linux)** | dev | B1 insufficient for .NET 8 + EF Core under concurrent load. B2 (2 cores, 3.5 GB) is minimum stable tier. |
| Azure App Service | .NET 8, Linux | dev | Hosts REST API. System-assigned Managed Identity for Key Vault and Azure SQL access. |
| Azure SQL Database | **General Purpose, Serverless, 1ΓÇô2 vCores** | dev | DTU tiers do not support Managed Identity auth in all configurations. Serverless auto-pauses when idle ΓÇö eliminates cost during off-hours. |
| Azure Key Vault | **Standard** | dev, prod | Stores connection string, Fabric workspace GUID, CORS origins. RBAC authorization enabled. |
| Application Insights | Workspace-based | dev, prod | Structured logging via ILogger + App Insights SDK. |
| Log Analytics Workspace | Pay-as-you-go | dev, prod | Central sink for all diagnostic logs. |

**Estimated dev monthly cost: ~$85ΓÇô100/month.** SQL Serverless auto-pause provides most savings.

---

### ≡ƒÅù∩╕Å 6.2 Bicep Module Structure

```
source/usda-report-managment/infra/
Γö£ΓöÇΓöÇ main.bicep                        ΓåÉ Orchestrator
Γö£ΓöÇΓöÇ bicepconfig.json                  ΓåÉ Linting rules (no-hardcoded-location, require-secure-params)
Γö£ΓöÇΓöÇ parameters/
Γöé   ΓööΓöÇΓöÇ dev.bicepparam                ΓåÉ Dev parameter values (no secrets)
ΓööΓöÇΓöÇ modules/
    Γö£ΓöÇΓöÇ swa.bicep                     ΓåÉ Azure Static Web Apps (Standard SKU + linked backend)
    Γö£ΓöÇΓöÇ appservice.bicep              ΓåÉ App Service Plan + App Service (.NET 8, MI enabled)
    Γö£ΓöÇΓöÇ sql.bicep                     ΓåÉ Azure SQL Server + Database (Serverless vCore)
    Γö£ΓöÇΓöÇ keyvault.bicep                ΓåÉ Key Vault + secrets + RBAC assignments
    ΓööΓöÇΓöÇ monitoring.bicep              ΓåÉ Application Insights + Log Analytics Workspace
```

**`main.bicep` parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `location` | string | Azure region |
| `environmentName` | string | `dev`, `test`, `prod` |
| `sqlAdminLogin` | string | SQL Server break-glass admin login |
| `sqlAdminPassword` | securestring | Break-glass password (pipeline secret only ΓÇö never in param files) |
| `fabricWorkspaceId` | securestring | Fabric workspace GUID |
| `corsAllowedOrigins` | array | SWA URL(s) allowed by backend CORS policy |
| `appServicePlanSku` | string | Default: `B2` |

**`parameters/dev.bicepparam`:**

```bicep
using '../main.bicep'

param location = 'eastus'
param environmentName = 'dev'
param sqlAdminLogin = 'sqladmin-usda-rpt'
// sqlAdminPassword and fabricWorkspaceId are securestring ΓÇö supplied from pipeline secrets, NOT in this file
param appServicePlanSku = 'B2'
param corsAllowedOrigins = [
  'http://localhost:4280'   // SWA CLI local dev
]
```

---

### ≡ƒÅù∩╕Å 6.3 Managed Identity Configuration

Per PLATFORM.md ┬º9.3 ΓÇö system-assigned Managed Identity on App Service for all resource access. No connection string passwords.

**App Service MI:**

```bicep
resource appService 'Microsoft.Web/sites@2023-01-01' = {
  name: 'app-usda-rpt-${environmentName}'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|8.0'
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      http20Enabled: true
    }
  }
}
```

**Key Vault RBAC ΓÇö Key Vault Secrets User only:**

```bicep
resource kvSecretsUserAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(keyVault.id, appServicePrincipalId, '4633458b-17de-408a-b874-0445c86b69e6')
  scope: keyVault
  properties: {
    roleDefinitionId: subscriptionResourceId(
      'Microsoft.Authorization/roleDefinitions',
      '4633458b-17de-408a-b874-0445c86b69e6'  // Key Vault Secrets User (read-only)
    )
    principalId: appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}
```

> **Role: Key Vault Secrets User.** Grants `get` and `list` on secrets only. Key Vault Contributor or Owner is prohibited.

**Azure SQL ΓÇö Managed Identity Grant (T-SQL, post-deploy):**

```sql
-- Run against sqldb-usda-rpt-dev as Entra ID admin after first deployment
CREATE USER [app-usda-rpt-dev] FROM EXTERNAL PROVIDER;
ALTER ROLE db_datareader ADD MEMBER [app-usda-rpt-dev];
ALTER ROLE db_datawriter ADD MEMBER [app-usda-rpt-dev];
-- DO NOT assign db_owner ΓÇö principle of least privilege
```

**Connection string format ΓÇö no credentials:**

```
Server=sql-usda-rpt-dev.database.windows.net;Database=sqldb-usda-rpt-dev;Authentication=Active Directory Managed Identity;Encrypt=True;TrustServerCertificate=False;
```

---

### ≡ƒÅù∩╕Å 6.4 Key Vault Secrets

| Secret Name | Value | Notes |
|-------------|-------|-------|
| `SqlConnectionString` | `Server=...;Database=...;Authentication=Active Directory Managed Identity;Encrypt=True;` | No credentials. Key Vault reference in app settings. |
| `FabricWorkspaceId` | `3432c18a-242c-4924-9a8d-4082c8a79b56` | Used by `FabricService` to construct trigger URL. |
| `CorsAllowedOrigins` | `https://<swa-hostname>.azurestaticapps.net` | No wildcard. Dev also includes `http://localhost:4280`. |
| `FabricNotebookId` | Notebook item GUID for `nb_usda_mpr_bronze_ingest` | Retrieved from Fabric workspace after notebook deploy. |

**Secret naming:** PascalCase, no hyphens ΓÇö avoids dotnet configuration provider section separator collision.

---

### ≡ƒÅù∩╕Å 6.5 SWA Γåö App Service Linking

#### Why Standard SKU is Required

SWA Free SKU does not support linked backends. Free SKU only supports managed Azure Functions. Linking an external App Service **requires Standard SKU** ΓÇö this is a hard platform constraint (PLATFORM.md ┬º9.4).

#### `linkedBackend` in Bicep

```bicep
resource swa 'Microsoft.Web/staticSites@2023-01-01' = {
  name: 'swa-usda-rpt-${environmentName}'
  location: location
  sku: {
    name: 'Standard'    // REQUIRED ΓÇö Free does not support linkedBackend
    tier: 'Standard'
  }
  properties: {
    buildProperties: { skipGithubActionWorkflowGeneration: true }
  }
}

resource swaBackendLink 'Microsoft.Web/staticSites/linkedBackends@2023-01-01' = {
  name: 'backend'
  parent: swa
  properties: {
    backendResourceId: linkedBackendId
    region: location
  }
}
```

**What linking provides:**
1. SWA routes `/api/*` to App Service ΓÇö no CORS preflight from browser to backend
2. SWA injects `X-MS-CLIENT-PRINCIPAL` header into every proxied request
3. Browser sees frontend and API on same origin ΓÇö cross-origin problem eliminated

---

### ≡ƒÅù∩╕Å 6.6 Diagnostic Settings

All resources emit logs to the shared Log Analytics Workspace. Retention: 30 days (dev), 90 days (prod).

**App Service:** `AppServiceHTTPLogs`, `AppServiceConsoleLogs`, `AppServiceAppLogs`, `AppServiceAuditLogs`, `AppServiceIPSecAuditLogs`, `AllMetrics`

**Azure SQL:** `SQLInsights`, `Errors`, `DatabaseWaitStatistics`, `QueryStoreRuntimeStatistics`, `SQLSecurityAuditEvents` (requires SQL Auditing enabled on server), `Basic` metrics

**Key Vault:** `AuditEvent` (all secret get/list/set operations ΓÇö critical for unauthorized-access detection), `AllMetrics`

---

### ≡ƒÅù∩╕Å 6.7 CI/CD Infrastructure

**Deployment commands:**

```bash
# Compile check
az bicep build --file source/usda-report-managment/infra/main.bicep

# What-if ΓÇö ALWAYS run before deploy; gate fails on unexpected deletions
az deployment group what-if \
  --resource-group rg-usda-rpt-dev \
  --template-file source/usda-report-managment/infra/main.bicep \
  --parameters source/usda-report-managment/infra/parameters/dev.bicepparam

# Deploy
az deployment group create \
  --resource-group rg-usda-rpt-dev \
  --template-file source/usda-report-managment/infra/main.bicep \
  --parameters source/usda-report-managment/infra/parameters/dev.bicepparam \
  --name "usda-rpt-infra-$(date +%Y%m%d%H%M%S)"
```

**Post-deploy steps (run once after first deploy):**
1. Grant MI access to Azure SQL ΓÇö run T-SQL block from ┬º6.3
2. Populate Key Vault secrets ΓÇö `SqlConnectionString`, `FabricWorkspaceId`, `FabricNotebookId`, `CorsAllowedOrigins` (update with deployed SWA hostname)
3. Verify SWAΓÇôApp Service link shows `Linked` status

---

### ≡ƒÅù∩╕Å 6.8 Security Hardening

**HTTPS-Only + TLS 1.2:**

```bicep
properties: {
  httpsOnly: true
  siteConfig: {
    minTlsVersion: '1.2'
    ftpsState: 'Disabled'
    http20Enabled: true
  }
}
```

**SQL Firewall ΓÇö App Service outbound IPs only (no catch-all Azure services rule):**

```bicep
resource sqlFirewallRules 'Microsoft.Sql/servers/firewallRules@2023-05-01-preview' = [for ip in appServiceOutboundIps: {
  name: 'allow-appservice-${replace(ip, '.', '-')}'
  parent: sqlServer
  properties: { startIpAddress: ip, endIpAddress: ip }
}]
```

> **Prod target:** Private endpoint + VNet integration provides stronger isolation. IP-based allowlisting is acceptable for dev.

**Key Vault ΓÇö Soft-delete, purge protection, RBAC authorization:**

```bicep
properties: {
  enableRbacAuthorization: true
  enableSoftDelete: true
  softDeleteRetentionInDays: 90
  enablePurgeProtection: true   // Irreversible ΓÇö confirm before prod deploy
}
```

**Resource tagging ΓÇö all resources:**

```bicep
var resourceTags = {
  environment: environmentName
  project: 'usda-report-management'
  owner: 'data-analytics-team'
  costCenter: 'TBD'
  createdBy: 'platform-engineer-bicep'
}
```

---

## ≡ƒº¬ Tester ΓÇö Section 7: Testing Strategy & Plan

> **Author:** ≡ƒº¬ Tester

### ≡ƒº¬ 7.1 Test Framework Inventory

#### Frontend ΓÇö `source/usda-report-managment/web/`

| Level | Framework | Notes |
|-------|-----------|-------|
| Unit / Component | **Vitest** + **React Testing Library** | `devDependencies` in `web/package.json` |
| DOM environment | **jsdom** | Vitest built-in via `vite.config.ts` `environment: 'jsdom'` |
| HTTP mocking | **MSW (Mock Service Worker) v2** | Mocks all `/api/*` calls in unit tests |
| E2E | **Playwright** (TypeScript) | `devDependencies` in `e2e/package.json` |

```json
// web/package.json devDependencies additions
"vitest": "^2.x",
"@testing-library/react": "^16.x",
"@testing-library/user-event": "^14.x",
"@testing-library/jest-dom": "^6.x",
"msw": "^2.x",
"jsdom": "^24.x"
```

#### Backend ΓÇö `source/usda-report-managment/api/`

| Level | Framework | Notes |
|-------|-----------|-------|
| Unit | **xUnit** + **NSubstitute** | `UsdaReportManagement.Api.Tests.csproj` |
| Integration | **xUnit** + `WebApplicationFactory<Program>` | `Microsoft.AspNetCore.Mvc.Testing` |
| SQL test DB | Azure SQL test database / LocalDB in CI | Connection string via `appsettings.Test.json` |

```xml
<!-- NuGet packages -->
<PackageReference Include="xunit" Version="2.9.x" />
<PackageReference Include="NSubstitute" Version="5.x" />
<PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" Version="8.x" />
<PackageReference Include="Microsoft.EntityFrameworkCore.InMemory" Version="8.x" />
<PackageReference Include="FluentAssertions" Version="6.x" />
```

---

### ≡ƒº¬ 7.2 Frontend Unit Tests

All tests use **Arrange-Act-Assert**. Each test references the SPEC.md requirement it validates.

#### `swaAuth.test.ts` ΓÇö `getSwaUser()`, `toCurrentUser()`, `logout()`

```typescript
// Verifies: PLATFORM.md ┬º3.4, SPEC NF1.1, NF1.3
describe('getSwaUser', () => {
  it('returns current user when /.auth/me responds with a principal', async () => { ... });
  it('returns null when /.auth/me response has empty clientPrincipal', async () => { ... });
  it('returns null when /.auth/me fetch fails with network error', async () => { ... });
});
describe('logout', () => {
  it('redirects to /.auth/logout', () => { ... });
});
```

MSW handler: `rest.get('/.auth/me', ...)` ΓÇö simulates auth states without real SWA runtime.

---

#### `AddReportModal.test.tsx` ΓÇö Verifies SPEC F2.1ΓÇôF2.12

```typescript
describe('AddReportModal ΓÇö Step 1: form', () => {
  it('renders all required fields: Report Name, Program, Category, URL, Frequency, Start Date', () => { ... });
  it('shows inline validation errors when Save is clicked with empty required fields', () => { ... });
  it('rejects invalid URL format with inline error', () => { ... });
  it('clears validation errors after user corrects a field', () => { ... });
  it('disables Save button while submission is in progress', () => { ... });
  it('advances to Step 2 on successful API response from POST /api/reports', async () => { ... });
  it('displays 409 duplicate-name error inline when API returns 409', async () => { ... });
});

describe('AddReportModal ΓÇö Step 2: run selection', () => {
  it('presents Run Now and Schedule with Next Run options', () => { ... });
  it('calls POST /api/reports/{id}/trigger and displays job ID on Run Now', async () => { ... });
  it('shows Fabric trigger failure notification but does NOT roll back saved report', async () => { ... });
  it('closes modal and refreshes report list on Schedule selection', async () => { ... });
});
```

---

#### `InactivateModal.test.tsx` ΓÇö Verifies SPEC F3.1ΓÇôF3.8

```typescript
describe('InactivateModal', () => {
  it('displays the target report name in the modal heading', () => { ... });
  it('disables Confirm button when Reason has fewer than 10 characters', () => { ... });
  it('enables Confirm button when Reason reaches 10 characters', () => { ... });
  it('calls POST /api/reports/{id}/inactivate on Confirm click', async () => { ... });
  it('closes modal and fires onSuccess callback on 200 response', async () => { ... });
  it('shows error notification and keeps modal open on API failure', async () => { ... });
  it('closes modal without API call on Cancel click', () => { ... });
});
```

---

#### `ReportsTable.test.tsx` ΓÇö Verifies SPEC F1.1ΓÇôF1.7

```typescript
describe('ReportsTable', () => {
  it('renders one row per active report returned by GET /api/reports', async () => { ... });
  it('filters rows by Report Name when search input is typed', async () => { ... });
  it('filters rows by USDA Category when search input matches category text', async () => { ... });
  it('sorts rows ascending on first click of Report Name column header', async () => { ... });
  it('sorts rows descending on second click of Report Name column header', async () => { ... });
  it('renders empty-state message when API returns an empty array', async () => { ... });
  it('renders error state when GET /api/reports returns a non-200 response', async () => { ... });
});
```

---

#### `InactiveReportsPage.test.tsx` ΓÇö Verifies SPEC F4.1ΓÇôF4.5

```typescript
describe('InactiveReportsPage', () => {
  it('renders Report Name, Category, Inactivation Date, Inactivated By, and Reason columns', async () => { ... });
  it('does NOT render any action column or Inactivate button', async () => { ... });
  it('filters inactive rows by Report Name when search input is typed', async () => { ... });
  it('renders empty-state message when no inactive reports exist', async () => { ... });
});
```

---

### ≡ƒº¬ 7.3 Backend Unit Tests

#### `ReportServiceTests.cs` ΓÇö Verifies SPEC F1.1, F2.3ΓÇôF2.8, F3.3ΓÇôF3.8, NF1.3

```csharp
// GetActiveReportsAsync
[Fact] public async Task GetActiveReportsAsync_ReturnsOnlyActiveStatusReports() { ... }
[Fact] public async Task GetActiveReportsAsync_ReturnsEmptyList_WhenNoActiveReportsExist() { ... }

// AddReportAsync
[Fact] public async Task AddReportAsync_HappyPath_ReturnsCreatedReport_WithSystemGeneratedFields() { ... }
[Fact] public async Task AddReportAsync_ExtractsAddedByUpn_FromClaimsPrincipal_NotRequestBody() { ... }
[Fact] public async Task AddReportAsync_ThrowsConflictException_WhenDuplicateReportNameExists_CaseInsensitive() { ... }

// InactivateReportAsync
[Fact] public async Task InactivateReportAsync_ExecutesAtomicTransaction_UpdateAndInsertInSingleScope() { ... }
[Fact] public async Task InactivateReportAsync_ThrowsNotFoundException_WhenReportIdDoesNotExist() { ... }
[Fact] public async Task InactivateReportAsync_ThrowsValidationException_WhenReasonIsFewerThan10Characters() { ... }
[Fact] public async Task InactivateReportAsync_RecordsInactivatedByUpn_FromClaimsPrincipal_NotRequestBody() { ... }
```

---

#### `FabricServiceTests.cs` ΓÇö Verifies SPEC F2.10ΓÇôF2.12

```csharp
[Fact] public async Task TriggerNotebookAsync_PostsToCorrectFabricEndpoint_WithReportIdParameter() { ... }
[Fact] public async Task TriggerNotebookAsync_IncludesBearerToken_InAuthorizationHeader() { ... }
[Fact] public async Task TriggerNotebookAsync_ReturnsFabricJobRunId_OnSuccessfulResponse() { ... }
[Fact] public async Task TriggerNotebookAsync_UsesWorkspaceGuid_FromKeyVaultConfig_NotUserInput() { ... }
```

---

#### `SwaIdentityExtensionsTests.cs` ΓÇö Verifies PLATFORM.md ┬º3.4, SPEC NF1.1, NF1.3, NF1.4

```csharp
[Fact] public void GetClaimsPrincipal_ReturnsValidPrincipal_WhenHeaderContainsValidBase64Json() { ... }
[Fact] public void GetClaimsPrincipal_ReturnsNull_WhenXMsClientPrincipalHeaderIsMissing() { ... }
[Fact] public void GetClaimsPrincipal_ReturnsNull_WhenHeaderValueIsNotValidBase64() { ... }
[Fact] public void RequirePrincipal_Throws401_WhenPrincipalIsNull() { ... }
```

---

### ≡ƒº¬ 7.4 Integration Tests

`WebApplicationFactory<Program>` with dedicated Azure SQL test database (LocalDB in CI). `EnsureCreated()` + seed in `IAsyncLifetime.InitializeAsync()`. All assertions use **FluentAssertions**. `IFabricService` substituted with NSubstitute mock until P2 confirmed.

#### `ReportsEndpointsTests.cs` ΓÇö Verifies SPEC F1.1, F1.5, F2.3ΓÇôF2.8, NF1.1, NF3.3, NF3.4

```csharp
[Fact] public async Task GetReports_Returns200_WithActiveReportList() { ... }
[Fact] public async Task GetReports_Returns401_WhenXMsClientPrincipalHeaderIsMissing() { ... }
[Fact] public async Task GetReports_ReturnsOnlyActiveStatus_NeverInactiveRecords() { ... }
[Fact] public async Task PostReport_Returns201_WithCreatedReport_AndSystemGeneratedIds() { ... }
[Fact] public async Task PostReport_Returns400_WhenSourceUrlIsInvalidFormat() { ... }
[Fact] public async Task PostReport_Returns409_WhenReportNameAlreadyExists_CaseInsensitive() { ... }
[Fact] public async Task PostReport_Returns401_WhenXMsClientPrincipalHeaderIsMissing() { ... }
[Fact] public async Task PostReport_DoesNotAcceptAddedByUpn_FromRequestBody() { ... }
[Fact] public async Task Options_Returns403_WhenOriginIsNotOnAllowlist() { ... }
[Fact] public async Task Options_Returns200_WithCorsHeaders_ForAllowlistedOrigin() { ... }
```

---

#### `InactivationsEndpointsTests.cs` ΓÇö Verifies SPEC F3.1ΓÇôF3.8, F2.9ΓÇôF2.12, OWASP A08

```csharp
[Fact] public async Task PostInactivate_Returns200_WhenValidReportAndReason() { ... }
[Fact] public async Task PostInactivate_Returns400_WhenReasonIsFewerThan10Characters() { ... }
[Fact] public async Task PostInactivate_Returns404_WhenReportIdDoesNotExist() { ... }
[Fact] public async Task PostInactivate_Returns401_WhenXMsClientPrincipalHeaderIsMissing() { ... }
[Fact] public async Task PostInactivate_IsAtomic_BothUpdateAndAuditInsertAreCommitted() { ... }
[Fact] public async Task PostInactivate_IsAtomic_NeitherUpdateNorAuditInsertPersist_OnDbFailure() { ... }
[Fact] public async Task PostTrigger_Returns202_EvenWhenFabricApiCallFails_NotebookErrorIsNonBlocking() { ... }
[Fact] public async Task PostTrigger_Returns401_WhenXMsClientPrincipalHeaderIsMissing() { ... }
```

---

### ≡ƒº¬ 7.5 E2E Tests (Playwright)

One spec file per SPEC.md user journey. Playwright fixture seeds test data via direct API calls before each test. All specs run against: SWA CLI (port 4280) ΓåÆ .NET API (port 5296) ΓåÆ SQL test DB.

**Config:** `e2e/playwright.config.ts` ΓÇö `baseURL: 'http://localhost:4280'`, `storageState` fixture handles SWA CLI mock auth.

---

#### `journey1-view-catalog.spec.ts` ΓÇö Verifies SPEC Journey 1, F1.1ΓÇôF1.5

```typescript
test('redirects unauthenticated user to /.auth/login/aad', async ({ page }) => { ... });
test('loads Active Reports page after authentication', async ({ page }) => { ... });
test('active report count badge displays correct number of seeded reports', async ({ page }) => { ... });
test('search by report name filters visible rows', async ({ page }) => { ... });
test('clicking Report Name column header sorts rows ascending', async ({ page }) => { ... });
test('clicking Report Name column header twice sorts rows descending', async ({ page }) => { ... });
```

---

#### `journey2-add-report.spec.ts` ΓÇö Verifies SPEC Journey 2, F2.1ΓÇôF2.12 (Run Now path)

```typescript
test('Add Report button is visible and opens the modal', async ({ page }) => { ... });
test('submitting empty form shows required-field validation errors', async ({ page }) => { ... });
test('submitting duplicate report name shows 409 error inline', async ({ page }) => { ... });
test('valid form submission advances to Step 2 run selection screen', async ({ page }) => { ... });
test('selecting Run Now triggers notebook and shows notification with Fabric job run ID', async ({ page }) => { ... });
test('new report appears in the Active Reports table after modal closes', async ({ page }) => { ... });
test('success notification slides down from the top after report is added', async ({ page }) => { ... });
```

---

#### `journey2b-schedule.spec.ts` ΓÇö Verifies SPEC F2.9 (Schedule path)

```typescript
test('selecting Schedule with Next Run closes modal without job ID in notification', async ({ page }) => { ... });
test('scheduled report appears in the Active Reports table', async ({ page }) => { ... });
```

---

#### `journey3-inactivate.spec.ts` ΓÇö Verifies SPEC Journey 3, F3.1ΓÇôF3.8, SC3

```typescript
test('clicking Deactivate opens InactivateModal with the correct report name', async ({ page }) => { ... });
test('Confirm Inactivation button is disabled when Reason has fewer than 10 characters', async ({ page }) => { ... });
test('confirming inactivation removes the report from Active Reports table', async ({ page }) => { ... });
test('inactivated report appears in Inactive Reports tab with correct audit fields', async ({ page }) => { ... });
test('Cancel closes the modal without any changes to the report list', async ({ page }) => { ... });
```

---

#### `journey4-inactive-log.spec.ts` ΓÇö Verifies SPEC Journey 4, F4.1ΓÇôF4.5, SC4

```typescript
test('navigating to Inactive Reports tab loads the inactive reports list', async ({ page }) => { ... });
test('Inactivated By, Reason, and Frequency columns are visible', async ({ page }) => { ... });
test('no Inactivate or action buttons are present on any row', async ({ page }) => { ... });
test('sorting by Inactivation Date column works correctly', async ({ page }) => { ... });
```

---

### ≡ƒº¬ 7.6 Test Data Strategy

| Layer | Strategy | Mechanism |
|---|---|---|
| **Frontend unit** | MSW v2 handlers in `src/__tests__/mocks/handlers.ts` mock all `/api/*` calls with typed fixtures | `msw` + Vitest `beforeAll` / `afterEach` |
| **Backend unit** | NSubstitute mocks for `IReportRepository`, `IFabricService`, `ClaimsPrincipal`. No database. | Pure in-memory, per test |
| **Backend integration** | Dedicated Azure SQL test database. `TestWebApplicationFactory` overrides connection string. Fresh seed per class. `IFabricService` NSubstitute-substituted until P2. | `xUnit IAsyncLifetime` |
| **E2E** | `test.beforeEach` fixture seeds via `request.post('/api/reports', ...)`. Tests use seeded report IDs ΓÇö never hardcoded production IDs. | `@playwright/test` `request` API |

**Seed data constants** (`e2e/fixtures/reports.ts`):
- `SEED_ACTIVE_REPORT_1`: `{ reportName: 'USDA MPR Daily Hog', reportProgram: 'MPR', ... }`
- `SEED_ACTIVE_REPORT_2`: `{ reportName: 'USDA MARS Weekly Grain', reportProgram: 'MARS', ... }`
- `SEED_INACTIVE_REPORT_1`: seeded via API + immediate inactivation in Journey 4 `beforeEach`

All seed values use clearly synthetic data. No real USDA URLs or credentials.

---

### ≡ƒº¬ 7.7 100% Pass Gate

| Rule | Detail |
|---|---|
| **No deploy without green** | CI pipeline blocks deployment on any test failure at any level |
| **Pipeline sequence** | `lint` ΓåÆ `unit (frontend)` ΓåÆ `unit (backend)` ΓåÆ `integration (backend)` ΓåÆ `E2E` ΓÇö each stage gates the next |
| **Fabric mock gate** | "Run Now" E2E journey and `/trigger` integration tests use mocked `IFabricService` until **P2** (Integrator confirms `nb_usda_mpr_bronze_ingest` parameterized). Tester records this in an explicit `TODO` comment. When P2 confirmed: mock removed, full trigger path re-verified before closing. |
| **Regression rule** | Full suite runs at the end of every milestone. Any regression blocks milestone close ΓÇö no exceptions. |
| **Pre-release gate** | Before ≡ƒÜÇ Release Manager pushes to any shared environment, ≡ƒº¬ Tester confirms: |

```
≡ƒº¬ Tester ΓÇö Pre-release verification:

  Frontend unit:     XX/XX Γ£à
  Backend unit:      XX/XX Γ£à
  Integration:       XX/XX Γ£à
  E2E (Playwright):  XX/XX Γ£à  (journey2 Run Now: MOCKED pending P2 / LIVE after P2 confirmed)

  All tests passing. Ready for release.
```

**Implement phase is not done** until all four SPEC.md user journeys have green Playwright coverage.

---

### ≡ƒº¬ 7.8 Test File Locations

```
source/usda-report-managment/
Γö£ΓöÇΓöÇ web/
Γöé   ΓööΓöÇΓöÇ src/
Γöé       Γö£ΓöÇΓöÇ auth/__tests__/
Γöé       Γöé   ΓööΓöÇΓöÇ swaAuth.test.ts
Γöé       ΓööΓöÇΓöÇ features/
Γöé           Γö£ΓöÇΓöÇ active-reports/__tests__/
Γöé           Γöé   Γö£ΓöÇΓöÇ AddReportModal.test.tsx
Γöé           Γöé   Γö£ΓöÇΓöÇ InactivateModal.test.tsx
Γöé           Γöé   Γö£ΓöÇΓöÇ BulkActionBar.test.tsx
Γöé           Γöé   ΓööΓöÇΓöÇ ReportsTable.test.tsx
Γöé           ΓööΓöÇΓöÇ inactive-reports/__tests__/
Γöé               ΓööΓöÇΓöÇ InactiveReportsPage.test.tsx
Γö£ΓöÇΓöÇ api/
Γöé   ΓööΓöÇΓöÇ Tests/
Γöé       Γö£ΓöÇΓöÇ UsdaReportManagement.Api.Tests.csproj
Γöé       Γö£ΓöÇΓöÇ Unit/
Γöé       Γöé   Γö£ΓöÇΓöÇ ReportServiceTests.cs
Γöé       Γöé   Γö£ΓöÇΓöÇ FabricServiceTests.cs
Γöé       Γöé   ΓööΓöÇΓöÇ SwaIdentityExtensionsTests.cs
Γöé       ΓööΓöÇΓöÇ Integration/
Γöé           Γö£ΓöÇΓöÇ TestWebApplicationFactory.cs
Γöé           Γö£ΓöÇΓöÇ ReportsEndpointsTests.cs
Γöé           ΓööΓöÇΓöÇ InactivationsEndpointsTests.cs
ΓööΓöÇΓöÇ e2e/
    Γö£ΓöÇΓöÇ package.json
    Γö£ΓöÇΓöÇ playwright.config.ts
    Γö£ΓöÇΓöÇ fixtures/
    Γöé   ΓööΓöÇΓöÇ reports.ts
    ΓööΓöÇΓöÇ specs/
        Γö£ΓöÇΓöÇ journey1-view-catalog.spec.ts
        Γö£ΓöÇΓöÇ journey2-add-report.spec.ts
        Γö£ΓöÇΓöÇ journey2b-schedule.spec.ts
        Γö£ΓöÇΓöÇ journey3-inactivate.spec.ts
        ΓööΓöÇΓöÇ journey4-inactive-log.spec.ts
```

**Test runner commands:**

| Command | What it runs |
|---|---|
| `cd web && npx vitest run` | All frontend unit tests |
| `cd api && dotnet test --filter Category=Unit` | Backend unit tests only |
| `cd api && dotnet test --filter Category=Integration` | Backend integration tests only |
| `cd api && dotnet test` | All backend tests |
| `cd e2e && npx playwright test` | All E2E journeys |

---

*End of PLAN.md ΓÇö USDA Report Management*
