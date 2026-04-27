# Guymon Visitor Sign-In Kiosk

> **Status:** Draft
> **Author:** ðŸ” Business Analyst
> **Date:** 2026-04-09
> **Approved by:** _Pending_

---

## Overview

Seaboard Foods operates a processing plant in Guymon, Oklahoma where visitors currently sign in by handwriting their name, company, and date on a paper log managed by the receptionist. This application replaces that manual process with a sleek, branded iPad kiosk that captures visitor details electronically, notifies the host contact of their visitor's arrival, and stores all sign-in records for compliance review. The system includes a contact repository of Seaboard employees who may receive visitors, enabling visitors to select their host from a searchable list and triggering an automatic arrival notification. Authenticated views allow the receptionist to monitor today's traffic and administrators to search, filter, and export historical logs for audit purposes.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Security & Risk |
| **Level 2 Capability** | Governance & Compliance |
| **Rationale** | Visitor sign-in logs at a processing plant serve compliance, audit, and security tracking purposes. Maintaining an electronic record of who entered the facility, when, and whom they visited supports regulatory requirements and incident investigation. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **Visitor** | External person arriving at the plant (no account required) | Sign in quickly and notify their host contact of arrival |
| **Receptionist** | Front desk staff at the Guymon facility (Entra ID authenticated) | View today's visitor log in real time, assist visitors with the kiosk |
| **Admin / Security** | Security or compliance staff (Entra ID authenticated) | Review historical logs, search/filter/export records for audits, manage the contact repository |
| **Host Contact** | Seaboard Foods employee listed in the contact repository | Receive an automatic notification when their visitor arrives so they can come to reception |

---

## User Journeys

### Journey 1 â€” Visitor Signs In at the Kiosk
**Persona:** Visitor
**Trigger:** Visitor arrives at the Guymon front desk and approaches the iPad kiosk.
1. Kiosk displays a welcome screen with the Seaboard Foods logo and a "Sign In" button.
2. Visitor taps "Sign In." The button animates/pops out and briefly displays the text "Is McClain a Better Dev Than Stace?" for ~1–2 seconds, then automatically transitions to a clean, single-page sign-in form.
3. Visitor enters First Name, Last Name, and Company/Organization.
4. Visitor selects a Purpose of Visit from a dropdown (Meeting, Delivery, Contractor, Audit/Inspection, Tour, Other).
5. Visitor searches for and selects their Host Contact from a searchable dropdown populated from the active contact repository.
6. Date and Time are auto-populated (read-only) from the system clock.
7. Visitor taps "Submit."
8. System saves the sign-in record and sends an arrival notification to the selected host contact.
9. A confirmation screen displays: "Thank you, [First Name]. [Host Contact Name] has been notified of your arrival. Please have a seat."
10. After 5 seconds, the confirmation screen automatically returns to the welcome screen for the next visitor.

**Success:** Record saved, host contact notified, kiosk resets for the next visitor.

---

### Journey 2 â€” Host Contact Receives Arrival Notification
**Persona:** Host Contact
**Trigger:** A visitor completes sign-in and selects this host contact.
1. Host contact receives an email (and optionally a Teams message or SMS) within seconds of visitor sign-in.
2. Notification message reads: "Your visitor [First Last] from [Company] has arrived at the Guymon front desk for a [Purpose]. Please come to reception."
3. Host contact proceeds to the front desk to greet or authorize entry of their visitor.

**Success:** Host contact is aware of the visitor's arrival without the receptionist needing to call or message manually.

---

### Journey 3 â€” Receptionist Monitors Today's Log
**Persona:** Receptionist
**Trigger:** Receptionist opens the web app on their workstation browser during the work day.
1. Receptionist authenticates via Entra ID.
2. Dashboard displays today's visitor log in a sortable table: Time, Visitor Name, Company, Purpose, Host Contact, Notification Status.
3. Receptionist can see entries appear in near-real-time as new visitors sign in at the kiosk.
4. Receptionist can search or filter the day's entries by name, company, or host contact.

**Success:** Receptionist has live visibility into who has signed in today and whether host contacts have been notified.

---

### Journey 4 â€” Admin Searches and Exports Historical Logs
**Persona:** Admin / Security
**Trigger:** Admin needs records for an audit, incident investigation, or compliance report.
1. Admin authenticates via Entra ID.
2. Admin navigates to the historical log view.
3. Admin filters by date range, visitor name, company, host contact, or purpose.
4. Results display in a paginated table.
5. Admin exports the filtered results to CSV for external reporting.

**Success:** Admin retrieves the exact records needed without scrolling through paper logs.

---

### Journey 5 â€” Admin Manages the Contact Repository
**Persona:** Admin / Security
**Trigger:** A new employee needs to be added as a potential host, or an existing contact needs to be updated or deactivated.
1. Admin authenticates via Entra ID.
2. Admin navigates to the Contact Repository management screen.
3. Admin sees a list of all contacts (active and inactive) with columns: Name, Email, Phone, Department, Status.
4. To add a contact: Admin clicks "Add Contact," fills in Full Name, Email, Phone Number, Department (optional), and saves. Status defaults to Active.
5. To edit a contact: Admin clicks the edit icon on an existing row, modifies fields, and saves.
6. To deactivate a contact: Admin toggles the contact's status to Inactive. The contact no longer appears in the visitor kiosk dropdown but their historical records remain intact.
7. To reactivate a contact: Admin toggles the status back to Active.

**Success:** Contact repository is current; only active employees appear as selectable hosts on the kiosk.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The kiosk displays a welcome screen with the Seaboard Foods logo and a prominent "Sign In" button. | Must |
| F2 | The sign-in form captures: First Name (required), Last Name (required), Company/Organization (required), Purpose of Visit (required dropdown), and Host Contact (required searchable dropdown). | Must |
| F3 | Date and Time fields are auto-populated from the device/system clock and are read-only. | Must |
| F4 | The Host Contact dropdown is populated from the contact repository, showing only contacts with Active status. | Must |
| F5 | The Host Contact dropdown supports type-ahead search by name so visitors can find their contact quickly. | Must |
| F6 | On form submission, the system persists the sign-in record (all form fields plus date/time and selected host contact ID). | Must |
| F7 | On form submission, the system sends an arrival notification email to the selected host contact containing: visitor full name, company, purpose of visit, and arrival time. | Must |
| F8 | On form submission, the system optionally sends an arrival notification via Microsoft Teams and/or SMS to the selected host contact. | Should |
| F9 | After successful submission, a confirmation screen displays a thank-you message with the host contact's name and auto-returns to the welcome screen after 5 seconds. | Must |
| F10 | The kiosk operates in a public mode â€” no authentication required for visitors. | Must |
| F11 | The receptionist view (authenticated) displays today's visitor log as a sortable, searchable table with columns: Time, Visitor Name, Company, Purpose, Host Contact, Notification Status. | Must |
| F12 | The receptionist view updates in near-real-time as new visitors sign in. | Should |
| F13 | The admin view (authenticated) provides historical log search with filters: date range, visitor name, company, host contact, and purpose. | Must |
| F14 | The admin view supports exporting filtered log results to CSV. | Must |
| F15 | The admin view includes a Contact Repository management screen to add, edit, and deactivate/reactivate host contacts. | Must |
| F16 | Each contact record contains: Full Name, Email Address, Phone Number, Department (optional), and Active/Inactive status. | Must |
| F17 | Deactivated contacts are hidden from the kiosk dropdown but retained in the database with all historical associations intact. | Must |
| F18 | All authenticated views require Entra ID sign-in. | Must |
| F19 | Form validation prevents submission if any required field is empty or if no host contact is selected. | Must |
| F20 | The notification includes a standard message template: "Your visitor [First Last] from [Company] has arrived at the Guymon front desk for a [Purpose]. Please come to reception." | Must |
| F21 | When the visitor taps the Sign In button on the welcome screen, the button animates to display "Is McClain a Better Dev Than Stace?" for approximately 1–2 seconds before automatically navigating to the sign-in form. | Must |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | **Branding** | All screens use Seaboard Foods brand colors: Primary Blue `#02519B`, Accent Orange `#F0682E`, neutrals per the design system. Lato font family. Seaboard Foods logo on all screens. |
| NF2 | **Look & Feel** | The kiosk UI must be sleek, professional, and welcoming â€” appropriate for external visitors at a corporate processing plant. Minimal visual clutter. |
| NF3 | **Accessibility** | WCAG 2.1 AA compliance across all views. Touch-friendly targets (minimum 44Ã—44px) for iPad kiosk. |
| NF4 | **Responsiveness** | Kiosk form optimized for iPad landscape (primary) and portrait. Admin/receptionist views optimized for desktop browsers. |
| NF5 | **Performance** | Sign-in form submission and notification dispatch complete within 3 seconds under normal load. |
| NF6 | **Hosting** | Azure Static Web Apps (frontend) + Azure App Service (API backend). |
| NF7 | **Authentication** | Entra ID for receptionist and admin views. No authentication for kiosk visitor form. |
| NF8 | **Data Retention** | Sign-in records retained for a minimum of 3 years (exact policy to be confirmed â€” see Open Questions). |
| NF9 | **Security** | HTTPS everywhere. API endpoints for authenticated views require valid Entra ID tokens. Kiosk POST endpoint rate-limited to prevent abuse. Input sanitized server-side. |
| NF10 | **Notification Reliability** | Email notifications delivered via a reliable transport (e.g., Azure Communication Services, Microsoft Graph Send Mail). Failed notifications logged with retry capability. |
| NF11 | **Availability** | Target 99.5% uptime during plant operating hours (Monâ€“Sat, 6 AM â€“ 6 PM CT). |
| NF12 | **Scalability** | System supports up to 200 visitor sign-ins per day and a contact repository of up to 500 employees. |

---

## Seed Data

| # | Entity / Table | Volume | Description |
|---|---------------|--------|-------------|
| SD1 | Host Contacts | ~20â€“50 initial records | Seaboard Foods Guymon employees who regularly receive visitors. Includes name, email, phone, department. Sourced from the facility's current visitor contact list or HR directory. |
| SD2 | Purpose of Visit options | 6 records | Meeting, Delivery, Contractor, Audit/Inspection, Tour, Other. Loaded as reference data. |

---

## Out of Scope

- Badge printing or physical access control integration.
- Visitor pre-registration or appointment scheduling.
- Photo capture or ID scanning.
- Multi-facility support (this phase is Guymon only).
- Visitor check-out / departure logging.
- Integration with external visitor management platforms (e.g., Envoy, Proxyclick).
- Mobile app for host contacts (notifications arrive via existing channels â€” email, Teams, SMS).
- Custom notification preferences per host contact (all contacts receive alerts the same way in Phase 1).
- Offline/disconnected kiosk mode (iPad requires network connectivity).

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC1 | Paper sign-in log fully replaced at Guymon front desk | 100% of visitor sign-ins captured electronically within 2 weeks of launch |
| SC2 | Host contacts notified automatically on visitor arrival | â‰¥ 95% of sign-ins trigger a successful notification delivery |
| SC3 | Receptionist can view today's log without paper | Receptionist confirms the dashboard meets daily monitoring needs |
| SC4 | Admin can retrieve historical records for audit | Admin can search by date range + visitor name and export to CSV in under 30 seconds |
| SC5 | Contact repository is manageable by admin | Admin can add, edit, and deactivate contacts without developer assistance |
| SC6 | Visitors find the kiosk easy to use | Average sign-in completion time under 60 seconds (observed during pilot) |
| SC7 | Professional appearance suitable for external visitors | Positive qualitative feedback from facility management during UAT |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| OQ1 | What is the exact data retention policy â€” 3 years or longer? Does it align with a specific regulatory requirement? | Admin / Compliance | _Pending_ |
| OQ2 | Which notification channels are required at launch â€” email only, or email + Teams, or email + SMS? | Project Sponsor | _Pending â€” email is must-have; Teams/SMS are should-have_ |
| OQ3 | Should the host contact repository be seeded manually or synced from Entra ID / HR system? | Admin / IT | _Pending â€” Phase 1 assumes manual; sync could be Phase 2_ |
| OQ4 | Is there a specific iPad model and iOS version to target for kiosk mode? | IT / Facilities | _Pending_ |
| OQ5 | Does the kiosk need Guided Access (single-app mode) configuration, or is that handled by IT outside this project? | IT | _Pending_ |
| OQ6 | Are there any food-safety or biosecurity-related fields that should be captured during sign-in (e.g., "Have you visited another livestock facility in the last 48 hours?")? | Plant Management | _Pending â€” explicitly out of scope unless confirmed_ |
| OQ7 | Who approves the initial seed data for the contact repository? | Admin / HR | _Pending_ |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | ðŸ” Business Analyst | Initial draft â€” visitor sign-in kiosk with contact repository and arrival notifications |
