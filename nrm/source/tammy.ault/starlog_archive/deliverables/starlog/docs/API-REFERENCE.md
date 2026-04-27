# StarLog API Reference

> **Base URL:** `/api` (proxied through SWA in production)
> **Auth:** SWA Built-in Auth via `X-MS-CLIENT-PRINCIPAL` header
> **Content-Type:** `application/json`
> **Correlation ID:** Every response includes `X-Correlation-Id` header

---

## Common Patterns

### Authentication

All endpoints require authentication via SWA Built-in Auth. The `X-MS-CLIENT-PRINCIPAL` header is injected automatically by Azure Static Web Apps. In local development, SWA CLI emulates this header.

### Authorization Policies

| Policy | Roles Allowed |
|--------|--------------|
| `RequireResource` | Resource, Manager, Admin |
| `RequireManager` | Manager, Admin |
| `RequireAdmin` | Admin only |

### Error Response Shape

All error responses follow a consistent format:

```json
{
  "status": 404,
  "title": "Not Found",
  "detail": "User not found."
}
```

| Status Code | Meaning |
|-------------|---------|
| 400 | Bad Request — invalid input or business rule violation |
| 401 | Unauthorized — user not authenticated or not found in system |
| 403 | Forbidden — insufficient role/permissions |
| 404 | Not Found — resource does not exist |
| 409 | Conflict — duplicate name or constraint violation |

### Pagination (Reports)

Report endpoints return paginated results:

```json
{
  "items": [],
  "totalCount": 150,
  "page": 1,
  "pageSize": 25,
  "totalPages": 6
}
```

### Health Check

```
GET /api/health
```

Returns `200 OK` with `Healthy` when the API and database are reachable.

---

## AuthController

**Base path:** `/api/auth`

### GET /api/auth/me

Returns the authenticated user's profile and permissions.

| | Detail |
|--|--------|
| **Auth** | `[Authorize]` — any authenticated user |
| **Params** | None |

**Response 200:**

```json
{
  "id": 1,
  "email": "john.doe@seaboardfoods.com",
  "displayName": "John Doe",
  "role": "Resource",
  "resourceType": "FTE",
  "managerName": "Jane Smith",
  "permissions": ["time-entry:write", "reports:read"]
}
```

**Response 404:** User not found in system.

---

## UsersController

**Base path:** `/api/users`

### GET /api/users

Lists users. Results are scoped by role: Admin sees all users, Manager sees direct reports, Resource sees only self.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Params** | None |

**Response 200:**

```json
[
  {
    "id": 1,
    "entraObjectId": "abc-123-def",
    "email": "john.doe@seaboardfoods.com",
    "displayName": "John Doe",
    "role": "Resource",
    "resourceType": "FTE",
    "managerId": 2,
    "managerName": "Jane Smith",
    "isActive": true,
    "createdAt": "2026-01-15T08:00:00Z",
    "updatedAt": "2026-03-20T14:30:00Z"
  }
]
```

---

### GET /api/users/{id}

Gets a specific user by ID. Scoped by role (same rules as list).

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Path** | `id` (int) — User ID |

**Response 200:** Single `UserDto` object (same shape as list item).

**Response 404:** User not found.

---

### PUT /api/users/{id}/role

Updates a user's role. Cannot change your own role.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — User ID |

**Request Body:**

```json
{
  "role": "Manager"
}
```

Valid roles: `Resource`, `Manager`, `Admin`

**Response 200:** Updated `UserDto`.

**Response 404:** User not found or attempted to change own role.

---

### PUT /api/users/{id}/manager

Updates a user's manager assignment. The target manager must exist and be active.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — User ID |

**Request Body:**

```json
{
  "managerId": 5
}
```

**Response 200:** Updated `UserDto`.

**Response 404:** User or manager not found.

---

### POST /api/users/sync

Syncs users from Microsoft Entra ID (Azure AD) via Graph API. Idempotent — running multiple times produces the same result.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Params** | None |

**Response 200:**

```json
{
  "created": 3,
  "updated": 12,
  "deactivated": 1,
  "total": 45,
  "errors": [],
  "syncedAt": "2026-03-25T12:00:00Z"
}
```

---

## ProjectsController

**Base path:** `/api/projects`

### GET /api/projects

Lists projects. Returns active projects by default.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | `includeInactive` (bool, default `false`) — include deactivated projects |

**Response 200:**

```json
[
  {
    "id": 1,
    "name": "ERP Migration",
    "isActive": true,
    "createdAt": "2026-01-10T08:00:00Z",
    "updatedAt": "2026-03-15T10:00:00Z"
  }
]
```

---

### GET /api/projects/{id}

Gets a specific project by ID.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Path** | `id` (int) — Project ID |

**Response 200:** Single `ProjectDto`.

**Response 404:** Project not found.

---

### POST /api/projects

Creates a new project.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Request Body:**

```json
{
  "name": "Data Platform Modernization"
}
```

**Response 201:** Created `ProjectDto` with `Location` header.

**Response 409:** Project name already exists.

---

### PUT /api/projects/{id}

Updates an existing project.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Project ID |

**Request Body:**

```json
{
  "name": "Updated Project Name"
}
```

**Response 200:** Updated `ProjectDto`.

**Response 404:** Project not found.

**Response 409:** Project name already exists.

---

### PATCH /api/projects/{id}/deactivate

Deactivates a project. Deactivated projects no longer appear in task dropdowns.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Project ID |

**Response 200:** Updated `ProjectDto` with `isActive: false`.

**Response 404:** Project not found.

---

### PATCH /api/projects/{id}/activate

Reactivates a previously deactivated project.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Project ID |

**Response 200:** Updated `ProjectDto` with `isActive: true`.

**Response 404:** Project not found.

---

## TasksController

**Base path:** `/api/tasks`

### GET /api/tasks

Lists tasks. Filterable by category and project. Returns active tasks by default.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | `category` (string, optional) — Filter by category (e.g., `ProjectTask`, `PTO`, `Incident`, `Training`, etc.) |
| **Query** | `projectId` (int, optional) — Filter by project |
| **Query** | `includeInactive` (bool, default `false`) — Include deactivated tasks |

**Response 200:**

```json
[
  {
    "id": 1,
    "name": "Development",
    "category": "ProjectTask",
    "projectId": 1,
    "projectName": "ERP Migration",
    "isActive": true,
    "createdAt": "2026-01-10T08:00:00Z",
    "updatedAt": "2026-03-15T10:00:00Z"
  }
]
```

**Response 400:** Invalid category value.

---

### GET /api/tasks/{id}

Gets a specific task by ID.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Path** | `id` (int) — Task ID |

**Response 200:** Single `TaskItemDto`.

**Response 404:** Task not found.

---

### POST /api/tasks

Creates a new task.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Request Body:**

```json
{
  "name": "Code Review",
  "category": "ProjectTask",
  "projectId": 1
}
```

For non-project tasks, omit `projectId`:

```json
{
  "name": "PTO",
  "category": "PTO",
  "projectId": null
}
```

**Response 201:** Created `TaskItemDto` with `Location` header.

**Response 404:** Referenced project not found.

**Response 409:** Task name already exists for this category/project.

---

### PUT /api/tasks/{id}

Updates an existing task.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Task ID |

**Request Body:**

```json
{
  "name": "Updated Task Name",
  "category": "ProjectTask",
  "projectId": 1
}
```

**Response 200:** Updated `TaskItemDto`.

**Response 404:** Task or referenced project not found.

**Response 409:** Task name already exists.

---

### PATCH /api/tasks/{id}/deactivate

Deactivates a task.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Task ID |

**Response 200:** Updated `TaskItemDto` with `isActive: false`.

**Response 404:** Task not found.

---

### PATCH /api/tasks/{id}/activate

Reactivates a previously deactivated task.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |
| **Path** | `id` (int) — Task ID |

**Response 200:** Updated `TaskItemDto` with `isActive: true`.

**Response 404:** Task not found.

---

## TimeEntriesController

**Base path:** `/api/time-entries`

### GET /api/time-entries

Gets the current user's time entry for the specified week.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | `weekStart` (DateOnly, required) — Monday of the target week (format: `YYYY-MM-DD`) |

**Response 200:**

```json
{
  "id": 42,
  "userId": 1,
  "userDisplayName": "John Doe",
  "weekStartDate": "2026-03-23",
  "status": "Draft",
  "totalHours": 32.5,
  "lines": [
    {
      "id": 101,
      "taskItemId": 1,
      "taskItemName": "Development",
      "projectName": "ERP Migration",
      "category": "ProjectTask",
      "monday": 8,
      "tuesday": 8,
      "wednesday": 8,
      "thursday": 6.5,
      "friday": 2,
      "lineTotal": 32.5,
      "notes": "Sprint 4 feature work"
    }
  ],
  "createdAt": "2026-03-23T08:00:00Z",
  "updatedAt": "2026-03-25T14:30:00Z"
}
```

**Response 401:** User not authenticated.

**Response 404:** No time entry found for the specified week.

---

### GET /api/time-entries/prepopulate

Pre-populates time entry lines for the specified week based on the prior week's entry pattern.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | `weekStart` (DateOnly, required) — Monday of the target week |

**Response 200:**

```json
{
  "weekStartDate": "2026-03-23",
  "lines": [
    {
      "taskItemId": 1,
      "taskItemName": "Development",
      "projectName": "ERP Migration",
      "category": "ProjectTask"
    },
    {
      "taskItemId": 5,
      "taskItemName": "PTO",
      "projectName": null,
      "category": "PTO"
    }
  ]
}
```

**Response 400:** Invalid week start date.

**Response 401:** User not authenticated.

---

### POST /api/time-entries

Creates or updates a time entry for the current user (upsert). If an entry already exists for the specified week, it is updated. Otherwise, a new entry is created.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |

**Request Body:**

```json
{
  "weekStartDate": "2026-03-23",
  "lines": [
    {
      "id": null,
      "taskItemId": 1,
      "monday": 8,
      "tuesday": 8,
      "wednesday": 8,
      "thursday": 8,
      "friday": 8,
      "notes": "Sprint 4 feature work"
    },
    {
      "id": null,
      "taskItemId": 5,
      "monday": 0,
      "tuesday": 0,
      "wednesday": 0,
      "thursday": 0,
      "friday": 0,
      "notes": null
    }
  ]
}
```

**Response 201:** Created `TimeEntryDto` (new entry).

**Response 200:** Updated `TimeEntryDto` (existing entry).

**Response 400:** Validation error or business rule violation.

**Response 403:** Entry is in a locked state (Approved).

---

### POST /api/time-entries/{id}/submit

Submits a Draft time entry for manager approval. Changes status from `Draft` to `Submitted`.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Path** | `id` (int) — Time Entry ID |

**Response 200:** Updated `TimeEntryDto` with `status: "Submitted"`.

**Response 400:** Entry is not in Draft status.

**Response 403:** User does not own this entry.

**Response 404:** Time entry not found.

---

### POST /api/time-entries/{id}/approve

Approves a Submitted time entry. Changes status from `Submitted` to `Approved`. Entry becomes read-only.

| | Detail |
|--|--------|
| **Auth** | `RequireManager` |
| **Path** | `id` (int) — Time Entry ID |

**Response 200:** Updated `TimeEntryDto` with `status: "Approved"`.

**Response 400:** Entry is not in Submitted status.

**Response 403:** User is not the manager of the entry owner or Admin.

**Response 404:** Time entry not found.

---

### POST /api/time-entries/{id}/reject

Rejects a Submitted time entry back to Draft. Changes status from `Submitted` to `Draft`.

| | Detail |
|--|--------|
| **Auth** | `RequireManager` |
| **Path** | `id` (int) — Time Entry ID |

**Response 200:** Updated `TimeEntryDto` with `status: "Draft"`.

**Response 400:** Entry is not in Submitted status.

**Response 403:** User is not the manager of the entry owner or Admin.

**Response 404:** Time entry not found.

---

### GET /api/time-entries/team

Gets team time entries for the specified week. Managers see their direct reports; Admins see all users.

| | Detail |
|--|--------|
| **Auth** | `RequireManager` |
| **Query** | `weekStart` (DateOnly, required) — Must be a Monday |

**Response 200:**

```json
[
  {
    "userId": 3,
    "displayName": "Alice Johnson",
    "resourceType": "FTE",
    "role": "Resource",
    "managerName": "Jane Smith",
    "weekStartDate": "2026-03-23",
    "status": "Submitted",
    "totalHours": 40,
    "isOverThreshold": false,
    "hasSubmitted": true
  }
]
```

**Response 400:** `weekStart` is not a Monday.

**Response 401:** User not authenticated.

---

## DashboardController

**Base path:** `/api/dashboard`

### GET /api/dashboard/personal

Returns the current user's personal dashboard data for the specified week.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | `weekStart` (DateOnly, required) — Monday of the target week |

**Response 200:**

```json
{
  "currentWeekHours": 38.5,
  "standardHours": 40,
  "isOverThreshold": false,
  "status": "Draft",
  "weekStartDate": "2026-03-23",
  "breakdownByProject": [
    { "name": "ERP Migration", "hours": 30, "percentage": 77.9 },
    { "name": "Data Platform", "hours": 8.5, "percentage": 22.1 }
  ],
  "breakdownByCategory": [
    { "name": "ProjectTask", "hours": 38.5, "percentage": 100 }
  ],
  "monthlyTrend": [
    { "weekStartDate": "2026-03-02", "totalHours": 40, "status": "Approved" },
    { "weekStartDate": "2026-03-09", "totalHours": 42, "status": "Approved" },
    { "weekStartDate": "2026-03-16", "totalHours": 40, "status": "Submitted" },
    { "weekStartDate": "2026-03-23", "totalHours": 38.5, "status": "Draft" }
  ]
}
```

**Response 401:** User not authenticated.

---

### GET /api/dashboard/team

Returns team dashboard data for the specified week. Managers see direct reports; Admins see all.

| | Detail |
|--|--------|
| **Auth** | `RequireManager` |
| **Query** | `weekStart` (DateOnly, required) — Monday of the target week |

**Response 200:**

```json
{
  "weekStartDate": "2026-03-23",
  "totalMembers": 8,
  "submittedCount": 5,
  "missingCount": 2,
  "approvedCount": 1,
  "members": [
    {
      "userId": 3,
      "displayName": "Alice Johnson",
      "resourceType": "FTE",
      "totalHours": 40,
      "status": "Submitted",
      "isOverThreshold": false,
      "hasSubmitted": true
    }
  ]
}
```

**Response 401:** User not authenticated.

---

## ReportsController

**Base path:** `/api/reports`

### Common Query Parameters (ReportFilterDto)

All report endpoints accept these filter parameters:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `startDate` | DateOnly | — | Filter start date |
| `endDate` | DateOnly | — | Filter end date |
| `resourceId` | int | — | Filter by specific resource |
| `projectId` | int | — | Filter by specific project |
| `taskId` | int | — | Filter by specific task |
| `weekNumber` | int | — | Filter by ISO week number |
| `resourceType` | string | — | Filter by resource type (FTE, CNTR) |
| `role` | string | — | Filter by role |
| `managerId` | int | — | Filter by manager |
| `sortBy` | string | `WeekStartDate` | Column to sort by |
| `sortDirection` | string | `desc` | Sort direction (`asc` or `desc`) |
| `page` | int | `1` | Page number |
| `pageSize` | int | `25` | Results per page |

---

### GET /api/reports/by-resource

Returns time data grouped by resource. Scoped by role (Resource sees self, Manager sees team, Admin sees all).

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | See Common Query Parameters above |

**Response 200:**

```json
{
  "items": [
    {
      "resourceName": "John Doe",
      "resourceType": "FTE",
      "role": "Resource",
      "managerName": "Jane Smith",
      "weekStartDate": "2026-03-23",
      "projectName": "ERP Migration",
      "taskName": "Development",
      "category": "ProjectTask",
      "totalHours": 32,
      "status": "Submitted",
      "isOverThreshold": false
    }
  ],
  "totalCount": 150,
  "page": 1,
  "pageSize": 25,
  "totalPages": 6
}
```

---

### GET /api/reports/by-project

Returns time data grouped by project. Scoped by role.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` |
| **Query** | See Common Query Parameters above |

**Response 200:**

```json
{
  "items": [
    {
      "projectName": "ERP Migration",
      "resourceName": "John Doe",
      "taskName": "Development",
      "weekStartDate": "2026-03-23",
      "totalHours": 32,
      "resourceType": "FTE"
    }
  ],
  "totalCount": 75,
  "page": 1,
  "pageSize": 25,
  "totalPages": 3
}
```

---

### GET /api/reports/utilization

Returns resource utilization percentages. Available to Managers and Admins only.

| | Detail |
|--|--------|
| **Auth** | `RequireManager` |
| **Query** | See Common Query Parameters above |

**Response 200:**

```json
{
  "items": [
    {
      "resourceName": "John Doe",
      "resourceType": "FTE",
      "role": "Resource",
      "totalHoursLogged": 160,
      "standardHours": 160,
      "utilizationPercent": 100.0,
      "weeksWithEntries": 4,
      "weeksInPeriod": 4
    }
  ],
  "totalCount": 45,
  "page": 1,
  "pageSize": 25,
  "totalPages": 2
}
```

---

### GET /api/reports/export

Exports a report to CSV, Excel, or PDF format.

| | Detail |
|--|--------|
| **Auth** | `RequireResource` (utilization requires `RequireManager`) |
| **Query** | `format` (string, required) — `csv`, `xlsx`, or `pdf` |
| **Query** | `reportType` (string, required) — `by-resource`, `by-project`, or `utilization` |
| **Query** | All common filter parameters |

**Response 200:** Binary file download with appropriate content type.

| Format | Content-Type | Extension |
|--------|-------------|-----------|
| CSV | `text/csv` | `.csv` |
| Excel | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | `.xlsx` |
| PDF | `application/pdf` | `.pdf` |

File name pattern: `starlog-report-{reportType}-{yyyyMMdd}.{ext}`

**Response 400:** Invalid format or reportType.

**Response 403:** Utilization report requested by Resource-role user.

---

## SettingsController

**Base path:** `/api/settings`

All Settings endpoints require **Admin** role.

### GET /api/settings

Returns system settings.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Response 200:**

```json
{
  "standardWorkWeekHours": 40,
  "overThresholdHours": 45,
  "dataRetentionMonths": 24
}
```

---

### PUT /api/settings

Updates system settings.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Request Body:**

```json
{
  "standardWorkWeekHours": 40,
  "overThresholdHours": 45,
  "dataRetentionMonths": 24
}
```

**Response 200:** Updated `SystemSettingsDto`.

---

### GET /api/settings/email

Returns email reminder configuration.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Response 200:**

```json
{
  "reminderEnabled": true,
  "reminderSchedule": "Weekly",
  "reminderDayOfWeek": "Monday",
  "reminderTime": "12:00",
  "resourceEmailTemplate": "Hi {DisplayName}, please submit your time entry for week of {WeekStart}.",
  "managerEmailTemplate": "Hi {DisplayName}, {MissingCount} of your direct reports have not submitted time entries."
}
```

---

### PUT /api/settings/email

Updates email reminder configuration.

| | Detail |
|--|--------|
| **Auth** | `RequireAdmin` |

**Request Body:**

```json
{
  "reminderEnabled": true,
  "reminderSchedule": "Weekly",
  "reminderDayOfWeek": "Monday",
  "reminderTime": "12:00",
  "resourceEmailTemplate": "Hi {DisplayName}, please submit your time entry for week of {WeekStart}.",
  "managerEmailTemplate": "Hi {DisplayName}, {MissingCount} of your direct reports have not submitted time entries."
}
```

**Response 200:** Updated `EmailSettingsDto`.

---

## Data Types Reference

### Enums

**UserRole:** `Resource`, `Manager`, `Admin`

**ResourceType:** `FTE`, `CNTR`

**TaskCategory:** `ProjectTask`, `PTO`, `Incident`, `ServiceRequest`, `MeetingsEvents`, `AuditSOX`, `Training`, `AIAutomation`, `BusinessVerticalResearch`, `Other`

**TimeEntryStatus:** `Draft`, `Submitted`, `Approved`

### Date Formats

| Type | Format | Example |
|------|--------|---------|
| `DateOnly` | `YYYY-MM-DD` | `2026-03-23` |
| `DateTime` | ISO 8601 | `2026-03-25T14:30:00Z` |

### JSON Conventions

- Property names use **camelCase**
- Null properties are omitted from responses
- Enum values are serialized as **strings** (not integers)
