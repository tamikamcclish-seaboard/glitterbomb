# StarLog User Guide

StarLog is the time tracking application for Seaboard Foods IT resources. Log your weekly project and non-project hours, view dashboards, submit for approval, and export reports.

---

## Getting Started

### Signing In

1. Navigate to StarLog in your browser
2. Click **Sign in with Microsoft**
3. Authenticate with your Seaboard Foods Entra ID (Microsoft 365) account
4. You are automatically provisioned from Active Directory — no separate account needed

### Navigation

StarLog uses a sidebar navigation with these sections:

| Menu Item | Available To | Description |
|-----------|-------------|-------------|
| Dashboard | All users | Personal hours summary and charts |
| Time Entry | All users | Weekly time entry form |
| Reports | All users | Filterable, exportable reports |
| Team Dashboard | Manager, Admin | Team submission status and approvals |
| Admin | Admin only | Projects, tasks, users, and settings management |

**Keyboard navigation:** Use `Tab` to move between interactive elements. A **Skip to Content** link appears on first `Tab` press for screen reader accessibility.

---

## For All Users (Resource Role)

### Dashboard

The personal dashboard provides an at-a-glance view of your time tracking status.

**What you see:**

- **Hours This Week** — Total hours logged for the current week vs. the standard work week (default 40 hours)
- **Submission Status** — Current status of your weekly entry: Draft, Submitted, or Approved
- **Project Breakdown** — Pie/bar chart showing hours split across projects and categories
- **Weekly Trend** — Bar chart of your total hours over the past 4 weeks

**Actions:**
- Click into any week in the trend chart to navigate to that week's time entry
- Use the week selector to view dashboard data for a different week

---

### Time Entry

This is where you log your weekly hours.

#### Entering Time

1. Navigate to **Time Entry** from the sidebar
2. Use the **week selector** to choose the target week (defaults to the current week)
3. The form displays **Monday through Friday** columns
4. If you entered time last week, your task rows are **pre-populated** from the prior week for faster entry
5. Click **Add Row** to add a new task line
6. For each row:
   - Select a **task** from the dropdown — tasks are organized into:
     - **Project Tasks** — linked to a specific project (e.g., Development, Testing, Design)
     - **Non-Project Tasks** — standalone categories:
       | Category | Description |
       |----------|-------------|
       | PTO | Paid time off |
       | INC (Incident) | Incident response and resolution |
       | SR (Service Request) | Service request work |
       | ME (Meetings/Events) | Meetings, events, ceremonies |
       | Audit/SOX | Audit and SOX compliance work |
       | Training | Training and professional development |
       | AI/Automation | AI and automation initiatives |
       | Business Vertical Research | Business domain research |
       | Other | Anything that doesn't fit above |
   - Enter **hours per day** (Mon–Fri) for that task
7. Changes **auto-save every 2 seconds** — no manual save needed
8. The **row total** and **weekly total** update automatically

#### Visual Indicators

- Weekly total **>= 45 hours** is highlighted in **red** (overtime threshold)
- Each row shows a line total on the right

#### Submitting Your Time

1. Review your entries and weekly total
2. Click **Submit** when complete
3. Your entry status changes from **Draft** → **Submitted**
4. Your manager receives the entry for review
5. A confirmation message appears on successful submission

#### Time Entry Statuses

| Status | Meaning | Can Edit? |
|--------|---------|-----------|
| **Draft** | Work in progress, not yet submitted | Yes |
| **Submitted** | Sent to manager for approval | No |
| **Approved** | Manager approved — entry is locked | No |

If your manager **rejects** your entry, it returns to **Draft** status and you can make changes and resubmit.

#### Tips

- Use prior week pre-population to save time — just adjust the hours
- Add notes to any line item for context (click the notes icon on a row)
- You can navigate to any past week to view or edit Draft entries

---

### Reports

View and export your time tracking data.

#### Available Reports

| Report | Description | Available To |
|--------|-------------|-------------|
| **By Resource** | Hours grouped by person, showing project, task, week, and status | All users (scoped) |
| **By Project** | Hours grouped by project, showing contributors and tasks | All users (scoped) |
| **Utilization** | Resource utilization percentages against standard hours | Manager, Admin |

**Note:** Resources see only their own data. Managers see their team. Admins see everyone.

#### Filtering and Sorting

Use the filter bar at the top of any report to narrow results:

- **Date Range** — Start and end dates
- **Project** — Specific project
- **Task** — Specific task
- **Resource** — Specific person (Manager/Admin only)
- **Resource Type** — FTE or Contractor
- **Manager** — Filter by manager (Admin only)
- **Week** — Specific week number

Click any **column header** to sort ascending/descending.

#### Exporting

1. Apply your desired filters
2. Click the **Export** button
3. Choose format:
   - **CSV** — Raw data for spreadsheets
   - **Excel (.xlsx)** — Formatted spreadsheet
   - **PDF** — Formatted document for printing/sharing
4. The file downloads with the naming pattern: `starlog-report-{type}-{date}.{ext}`

---

## For Managers (Manager Role)

Everything above, plus the following team management features.

### Team Dashboard

The team dashboard shows the submission status of all your direct reports for the selected week.

**What you see:**

- **Summary Bar** — Total team members, submitted count, missing count, approved count
- **Team Member Table** — Each direct report with:
  - Name and resource type (FTE/CNTR)
  - Total hours for the week
  - Submission status (Draft, Submitted, Approved)
  - Overtime indicator (red highlight at >= 45 hours)

#### Approving Time Entries

1. Navigate to **Team Dashboard**
2. Select the target week using the week selector
3. Find entries with **Submitted** status
4. Click into a team member's entry to review detail
5. Click **Approve** to approve the entry
   - Status changes to **Approved** and the entry becomes **read-only** for the resource

#### Rejecting Time Entries

1. Find a **Submitted** entry that needs corrections
2. Click **Reject**
3. The entry returns to **Draft** status
4. The resource can make changes and resubmit

#### Identifying Missing Submissions

- Team members who have **not submitted** for the week show a **missing** indicator
- The summary bar shows the count of missing submissions at a glance
- Use this to follow up with resources who haven't submitted their time

---

## For Admins (Admin Role)

Everything above, plus full access to the Admin panel and organization-wide data.

### Admin Panel

Access the Admin panel from the sidebar navigation. It contains **6 tabs** for managing the application.

---

#### Tab 1: Projects

Manage the list of projects that resources can log time against.

| Action | How |
|--------|-----|
| **View projects** | Projects are listed with name, status (active/inactive), and dates |
| **Create project** | Click **Add Project**, enter a name, and save |
| **Edit project** | Click a project row to edit the name |
| **Deactivate project** | Toggle the active switch — deactivated projects no longer appear in time entry dropdowns |
| **Reactivate project** | Toggle the active switch back on |

---

#### Tab 2: Tasks

Manage task definitions. Tasks are either linked to a project or standalone non-project categories.

| Action | How |
|--------|-----|
| **View tasks** | Tasks listed with name, category, project (if applicable), and status |
| **Filter tasks** | Use the category dropdown to filter (ProjectTask, PTO, Incident, etc.) |
| **Create task** | Click **Add Task**, select category, optionally select project, enter name |
| **Edit task** | Click a task row to edit name, category, or project assignment |
| **Deactivate / Reactivate** | Toggle the active switch |

---

#### Tab 3: Users

View and manage all users in the system.

| Action | How |
|--------|-----|
| **View users** | User list shows name, email, role, resource type, manager, and active status |
| **Change role** | Select a user, choose new role from dropdown (Resource, Manager, Admin). Cannot change your own role. |
| **Sync from AD** | Click **Sync Users** to pull the latest user list from Microsoft Entra ID (Azure Active Directory). New users are created, existing users are updated, removed users are deactivated. |

---

#### Tab 4: Manager Assignments

Reassign users to different managers.

| Action | How |
|--------|-----|
| **View assignments** | See each user's current manager |
| **Change manager** | Select a user, choose a new manager from the dropdown, and save |

Manager assignments affect which team members appear on a manager's Team Dashboard and who approves their time entries.

---

#### Tab 5: Email Settings

Configure the automated weekly reminder emails sent by StarLog.

| Setting | Description |
|---------|-------------|
| **Reminder Enabled** | Toggle on/off to enable or disable reminder emails |
| **Schedule** | Frequency of reminders (Weekly) |
| **Day of Week** | Day reminders are sent (default: Monday) |
| **Time** | Time of day reminders are sent (default: 12:00 PM) |
| **Resource Email Template** | Template for reminder emails sent to resources who haven't submitted |
| **Manager Email Template** | Template for summary emails sent to managers about missing submissions |

**Template variables:** Use `{DisplayName}`, `{WeekStart}`, and `{MissingCount}` as placeholders in email templates.

Use the **Preview** feature to see how the email will look before saving.

---

#### Tab 6: System Settings

Configure application-wide settings.

| Setting | Default | Description |
|---------|---------|-------------|
| **Standard Work Week Hours** | 40 | The expected number of hours per week for a full-time resource |
| **Overtime Threshold** | 45 | Hours at or above this value trigger the red overtime highlight |
| **Data Retention Period** | 24 months | How long historical time entry data is retained |

---

### Utilization Report (Admin/Manager)

The Utilization report is available as an additional tab in the Reports section for Managers and Admins.

**What it shows:**

- Resource name and type
- Total hours logged in the selected period
- Standard hours for the period (based on weeks × standard work week hours)
- **Utilization percentage** — (logged hours / standard hours) × 100
- Weeks with entries vs. weeks in the period

Use filters to narrow by date range, resource type, manager, or role. Export to CSV, Excel, or PDF.

---

## Tips & Shortcuts

| Tip | Description |
|-----|-------------|
| **Pre-population** | Your prior week's task rows auto-populate — just adjust hours |
| **Auto-save** | Changes save automatically every 2 seconds while editing |
| **Week navigation** | Use arrow buttons next to the week selector to quickly move between weeks |
| **Tab key** | Navigate between hour input fields using `Tab` (left to right, top to bottom) |
| **Export filtered data** | Apply filters first, then export — the export respects your current filters |
| **Skip to Content** | Press `Tab` on page load to reveal the skip-to-content link for keyboard navigation |

---

## FAQ

**Q: I can't find a project or task in the dropdown.**
A: Only active projects and tasks appear. Ask your Admin to activate or create the project/task you need.

**Q: I submitted my time but need to make a change.**
A: Ask your manager to reject the entry. It will return to Draft status so you can edit and resubmit.

**Q: My time entry shows "Approved" — can I still edit it?**
A: No. Approved entries are locked. Contact your Admin if a correction is needed.

**Q: I don't see the Team Dashboard or Admin panel.**
A: These are role-restricted. Team Dashboard requires Manager or Admin role. Admin panel requires Admin role. Contact your Admin to request a role change.

**Q: How do I know if my time is overdue?**
A: StarLog sends automated email reminders (if enabled by your Admin) every Monday at noon for any week with missing submissions.

**Q: What counts as overtime?**
A: The default overtime threshold is 45 hours/week. Hours at or above this value are highlighted in red. This threshold is configurable by Admins in System Settings.
