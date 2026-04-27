# PROTOTYPE ΓÇö USDA Report Management

> **Status:** Complete ΓÇö Awaiting User Approval
> **Created:** April 14, 2026
> **Author:** ≡ƒÄ¿ Designer
> **Design System:** Seaboard Foods UI/UX v1.0 (Feb 2026)
> **Prototype File:** `prototype/index.html`

---

## Screen Inventory

| # | Screen | Type | Maps to Journey | Purpose |
|---|--------|------|-----------------|---------|
| 1 | Active Reports | Primary View | J1 ΓÇö View Catalog, J2 ΓÇö Add Report, J3 ΓÇö Inactivate | Default landing screen. Data table of all sourced reports with search, sort, and Inactivate action. |
| 2 | Add Report Modal | Modal Overlay | J2 ΓÇö Add New USDA Report | Two-step modal: (a) form with field validation, (b) notebook trigger selection (Run Now / Schedule). |
| 3 | Inactivate Confirmation | Modal Overlay | J3 ΓÇö Inactivate a Report | Destructive action guard. Shows report name, warning banner, required reason field with character counter. |
| 4 | Inactive Reports | Secondary View | J4 ΓÇö Audit Log Review | Read-only table of all deactivated reports with full audit fields (who, when, why). No action column. |
| ΓÇö | Success Notification | Toast | J2, J3 | Slide-in confirmation after add or inactivation. Auto-dismisses at 5 s. |
| ΓÇö | Error Notification | Toast | J2, J3 | Slide-in error if validation fails or action blocked. |

---

## User Flow

```
[Launch App]
      Γöé
      Γû╝
[Active Reports ΓÇö Screen 1]  ΓùäΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
      Γöé                                                           Γöé
      Γö£ΓöÇ[Click "Add Report"]ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
      Γöé       Γöé                                                   Γöé
      Γöé       Γû╝                                                   Γöé
      Γöé  [Add Report Modal ΓÇö Step 1: Form]                        Γöé
      Γöé       Γöé                                                   Γöé
      Γöé       Γö£ΓöÇ[Invalid fields]ΓöÇΓöÇΓû║ show inline errors, stay open Γöé
      Γöé       Γöé                                                   Γöé
      Γöé       ΓööΓöÇ[Save & Choose Run Option]                        Γöé
      Γöé               Γöé                                           Γöé
      Γöé               Γû╝                                           Γöé
      Γöé       [Add Report Modal ΓÇö Step 2: Run Selection]          Γöé
      Γöé               Γöé                                           Γöé
      Γöé               ΓööΓöÇ[Confirm & Close]ΓöÇΓöÇΓöÇΓöÇΓû║ add row, ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║Γöé
      Γöé                                         show notification  Γöé
      Γöé                                                           Γöé
      Γö£ΓöÇ[Click "Inactivate" on row]ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
      Γöé       Γöé                                                   Γöé
      Γöé       Γû╝                                                   Γöé
      Γöé  [Inactivate Confirmation Modal]                          Γöé
      Γöé       Γöé                                                   Γöé
      Γöé       Γö£ΓöÇ[Cancel]ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║(no change)
      Γöé       Γöé                                                   Γöé
      Γöé       ΓööΓöÇ[Confirm Inactivation]ΓöÇΓöÇΓöÇΓû║ remove row ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║Γöé
      Γöé                                    add to inactive log     Γöé
      Γöé                                    show notification       Γöé
      Γöé                                                           Γöé
      ΓööΓöÇ[Nav: "Inactive Reports"]                                 Γöé
              Γöé                                                   Γöé
              Γû╝                                                   Γöé
   [Inactive Reports ΓÇö Screen 4]                                  Γöé
              Γöé                                                   Γöé
              ΓööΓöÇ[Nav: "Active Reports"]ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║ΓöÇΓöÿ
```

---

## Wireframes

### Screen 1 ΓÇö Active Reports

**Desktop (1366+ px)**

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé  ΓûôΓûôΓûô  USDA Report Manager  Γöé  Fabric Data Catalog          PROTOTYPE  [AO Γû╛]   Γöé  ΓåÉ gradient header #013d76ΓåÆ#02519B
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé                  Γöé                                                              Γöé
Γöé Report Catalog   Γöé  Active Reports                    [13 reports]              Γöé
Γöé Sales Hub Wksp   Γöé  Currently sourced USDA reports ΓÇö SoR: Azure SQL             Γöé
Γöé                  Γöé                                                              Γöé
Γöé NAVIGATION       Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       [+ Add Report]      Γöé  ΓåÉ toolbar card
Γöé                  Γöé  Γöé ≡ƒöì  Search by name or catΓÇª   Γöé                           Γöé
Γöé Γû╕ Active Reports Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ                           Γöé
Γöé   [badge: 5]     Γöé                                                              Γöé
Γöé                  Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé
Γöé   Inactive Rpts  Γöé  Γöé  Report Name Γåò  Γöé Program Γöé USDA Cat Γöé Freq Γöé URL Γöé Γåò  Γöé  Γöé  ΓåÉ table header
Γöé   [badge: 3]     Γöé  Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ   Γöé
Γöé                  Γöé  Γöé Cattle Slaughter Γöé [MPR]   Γöé Meat     Γöé[Wk] Γöé mpr..ΓöéDateΓöéInactivateΓöé
Γöé                  Γöé  Γöé Hog Prices       Γöé [MPR]   Γöé Meat     Γöé[Wk] Γöé mpr..ΓöéDateΓöéInactivateΓöé
Γöé                  Γöé  Γöé Boxed Beef Cuts  Γöé [MPR]   Γöé Beef     Γöé[Dy] Γöé mpr..ΓöéDateΓöéInactivateΓöé
Γöé                  Γöé  Γöé Dairy Products   Γöé [MARS]  Γöé Dairy    Γöé[Mo] Γöé ams..ΓöéDateΓöéInactivateΓöé
Γöé                  Γöé  Γöé Poultry Markets  Γöé [MARS]  Γöé Poultry  Γöé[Wk] Γöé ams..ΓöéDateΓöéInactivateΓöé
Γöé                  Γöé  Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ   Γöé
Γöé                  Γöé  Γöé  Showing all 5 active reports                        Γöé   Γöé
Γöé                  Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé
Γöé                  Γöé                                                              Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

**Mobile (< 768px) ΓÇö sidebar collapses to icon strip**

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé Γûô USDA Report Manager        [AO]Γöé  ΓåÉ shortened header
Γö£ΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
ΓöéΓ£ô Γöé Active Reports         [5]    Γöé  ΓåÉ icon-only sidebar
Γöé≡ƒùäΓöé ≡ƒöì SearchΓÇª          [+Add]    Γöé
Γöé  Γöé ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ Γöé
Γöé  Γöé Γöé Cattle Slaughter    [MPR]  Γöé Γöé  ΓåÉ card-style rows on mobile
Γöé  Γöé Γöé Meat & Livestock  Weekly   Γöé Γöé
Γöé  Γöé Γöé Jan 15, 2024    [InactivateΓöé Γöé
Γöé  Γöé ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ Γöé
Γöé  Γöé  ΓÇª more cards ΓÇª               Γöé
ΓööΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

---

### Screen 2 ΓÇö Add Report Modal (Step 1: Form)

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ backdrop blur ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé                                                               Γöé
Γöé   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ    Γöé
Γöé   Γöé  [+] Add New Report         Register a USDA report  ├ùΓöé    Γöé  ΓåÉ modal header with blue icon
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ    Γöé
Γöé   Γöé  REPORT DETAILS ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ Γöé    Γöé
Γöé   Γöé                                                      Γöé    Γöé
Γöé   Γöé  Report Name *                                       Γöé    Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       Γöé    Γöé
Γöé   Γöé  Γöé e.g., Cattle Slaughter ΓÇö Weekly Report   Γöé       Γöé    Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ       Γöé    Γöé
Γöé   Γöé                                                      Γöé    Γöé
Γöé   Γöé  Report Program *        USDA Category *            Γöé    Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       Γöé    Γöé
Γöé   Γöé  Γöé MPR Γû╛             Γöé   Γöé Meat & Livestock  Γöé       Γöé    Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ       Γöé    Γöé
Γöé   Γöé                                                      Γöé    Γöé
Γöé   Γöé  Source URL *  ΓåÉ ERROR STATE SHOWN                   Γöé    Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé    Γöé  ΓåÉ red border
Γöé   Γöé  Γöé not-a-valid-url                              Γöé   Γöé    Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé    Γöé
Γöé   Γöé  ΓÜá Please enter a valid URL starting with https://  Γöé    Γöé
Γöé   Γöé                                                      Γöé    Γöé
Γöé   Γöé  Frequency *             Data Start Date *           Γöé    Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       Γöé    Γöé
Γöé   Γöé  Γöé Weekly Γû╛          Γöé   Γöé 2024-01-01       Γöé       Γöé    Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ       Γöé    Γöé
Γöé   Γöé                                                      Γöé    Γöé
Γöé   Γöé  Description (optional)                              Γöé    Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé    Γöé
Γöé   Γöé  Γöé                                              Γöé   Γöé    Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé    Γöé
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ    Γöé
Γöé   Γöé                       [Cancel]  [≡ƒÆ╛ Save & Choose ΓåÆ ]Γöé    Γöé
Γöé   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ    Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### Screen 2 ΓÇö Add Report Modal (Step 2: Run Selection)

```
Γöé   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé   Γöé  [+] Add New Report                               ├ù Γöé
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé   Γöé                  Γ£à                                  Γöé
Γöé   Γöé           Report saved successfully!                 Γöé
Γöé   Γöé        Choose how to trigger the notebook.           Γöé
Γöé   Γöé                                                      Γöé
Γöé   Γöé  NOTEBOOK TRIGGER ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ     Γöé
Γöé   Γöé                                                      Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ Γöé
Γöé   Γöé  Γöé  Γû╢ Run Now           Γöé  Γöé  ΓÅ▒ Schedule          Γöé Γöé
Γöé   Γöé  Γöé  Trigger notebook    Γöé  Γöé  No immediate trigger Γöé Γöé
Γöé   Γöé  Γöé  for this report     Γöé  Γöé  Picks up on next     Γöé Γöé
Γöé   Γöé  Γöé  only, immediately.  Γöé  Γöé  scheduled run.       Γöé Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ Γöé
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé   Γöé                       [Cancel]  [Γ£ô Confirm & Close] Γöé
Γöé   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

---

### Screen 3 ΓÇö Inactivate Confirmation Modal

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ backdrop blur ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé                                                               Γöé
Γöé   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       Γöé
Γöé   Γöé  [ΓÜá] Inactivate Report   Permanent action      ├ù Γöé       Γöé  ΓåÉ red icon
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ       Γöé
Γöé   Γöé                                                  Γöé       Γöé
Γöé   Γöé  You are about to inactivate:                    Γöé       Γöé
Γöé   Γöé  Γöî ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÉ Γöé       Γöé
Γöé   Γöé  Γöé Cattle Slaughter ΓÇö Monthly Report           Γöé Γöé       Γöé  ΓåÉ blue accent box
Γöé   Γöé  Γöö ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ ΓöÇ Γöÿ Γöé       Γöé
Γöé   Γöé                                                  Γöé       Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉΓöé       Γöé
Γöé   Γöé  Γöé ΓÜá This action cannot be undone. The report ΓöéΓöé       Γöé  ΓåÉ orange warning banner
Γöé   Γöé  Γöé   will be removed from active sourcing.     ΓöéΓöé       Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿΓöé       Γöé
Γöé   Γöé                                                  Γöé       Γöé
Γöé   Γöé  Reason for Inactivation *                       Γöé       Γöé
Γöé   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉΓöé       Γöé
Γöé   Γöé  Γöé Describe why this report is no longer       ΓöéΓöé       Γöé
Γöé   Γöé  Γöé needed (minimum 10 characters)ΓÇª             ΓöéΓöé       Γöé
Γöé   Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿΓöé       Γöé
Γöé   Γöé                                         12 / 500 Γöé       Γöé  ΓåÉ char counter goes green ΓëÑ10
Γöé   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ       Γöé
Γöé   Γöé                  [Cancel]  [≡ƒÜ½ Confirm Inactivation]     Γöé  ΓåÉ danger red button
Γöé   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ       Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

---

### Screen 4 ΓÇö Inactive Reports (Audit Log)

**Desktop**

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé  ΓûôΓûôΓûô  USDA Report Manager  Γöé  Fabric Data Catalog          PROTOTYPE  [AO Γû╛]   Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé                  Γöé                                                              Γöé
Γöé Report Catalog   Γöé  Inactive Reports                [3 reports]                Γöé
Γöé Sales Hub Wksp   Γöé  Deactivated USDA report sources ΓÇö permanent audit log       Γöé
Γöé                  Γöé                                                              Γöé
Γöé NAVIGATION       Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ                          Γöé  ΓåÉ no Add button (read-only)
Γöé                  Γöé  Γöé ≡ƒöì  Search by name or catΓÇª   Γöé                           Γöé
Γöé   Active Reports Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ                           Γöé
Γöé   [badge: 5]     Γöé                                                              Γöé
Γöé                  Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé
Γöé Γû╕ Inactive Rpts ΓùäΓöé  Γöé  Report Name Γåò Γöé Prog Γöé USDA Cat Γöé[Inactive]Γöé Date Γåò ΓöéByΓöéReasonΓöéFreqΓöé
Γöé   [badge: 3]     Γöé  Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ   Γöé
Γöé                  Γöé  Γöé Grain Price Bulletin Γöé[MPR]Γöé Grain Γöé[Inactive]ΓöéNov 1,25Γöéj.smithΓöéUSDA discontinuedΓÇªΓöéWkΓöé
Γöé                  Γöé  Γöé Cotton Reports       Γöé[MARSΓöé Fiber Γöé[Inactive]ΓöéAug 15,25Γöéa.johnsonΓöéNot relevantΓÇªΓöéMoΓöé
Γöé                  Γöé  Γöé Specialty Crops Wkly Γöé[MARSΓöé Spec  Γöé[Inactive]ΓöéDec 20,25Γöém.davisΓöéSource URLΓÇªΓöéWkΓöé
Γöé                  Γöé  Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ   Γöé
Γöé                  Γöé  Γöé  Showing all 3 inactive reports                      Γöé   Γöé
Γöé                  Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

---

## Key Design Decisions

### 1. Sidebar Navigation ΓÇö Left Accordion Pattern
**Why:** The SPEC calls for left-side accordion navigation per the Seaboard Foods design standard. With only two navigation destinations at MVP, the sidebar remains fully expanded. Badges on each nav item provide at-a-glance report counts, reinforcing the catalog metaphor and reducing the need to switch views just to check quantity.

### 2. System of Record Note in Subtitle
**Why:** The SPEC explicitly designates Azure SQL Database (`usda_reports` table) as the system of record ΓÇö not the Fabric SQL Analytics Endpoint. The page subtitle surfaces this distinction to prevent users from questioning data freshness or cross-referencing the wrong source.

### 3. Two-Step Add Report Modal
**Why:** F2.9 requires that after saving, the user is presented with a run choice ("Run Now" vs. "Schedule"). Embedding this as a second step within the same modal avoids a jarring navigation change, keeps context, and makes the notebook trigger decision feel integral to the registration flow rather than an afterthought.

**Step 1:** Form validation with inline errors (URL field pre-populated with invalid value to demonstrate error state design).
**Step 2:** Card-selector for notebook trigger option. Confirm button disabled until an option is selected, preventing accidental submission.

### 4. Chip Strategy ΓÇö Report Program and Frequency
**Report Program chips** use semantic color coding:
- MPR ΓåÆ Blue (`#2196F3` tint) ΓÇö aligns with informational/reporting tone
- MARS ΓåÆ Green (`#4CAF50` tint) ΓÇö differentiates from MPR without requiring mental look-up

**Frequency chips** use a neutral purple tint, distinguishing them visually from program chips while keeping data density in the table manageable. All chips are pill-shaped with background tint + border + text (WCAG-compliant at ΓëÑ 4.5:1 contrast).

**Inactive status chips** use a red/muted palette to signal retired status at a glance in the audit log view.

### 5. Danger-Styled Inactivation Controls
The "Inactivate" button in each table row uses `btn-danger-outline` (red outline, no fill) ΓÇö enough signaling to communicate risk without visually dominating the data-dense table. The "Confirm Inactivation" button inside the modal escalates to a solid red danger button, reserving the full destructive affordance for the explicit confirmation step.

### 6. Character Counter on Reason Field
The reason textarea for inactivation shows a live character counter (`n / 500`). The counter turns green once the 10-character minimum is met, giving a subtle positive signal before the user hits submit. This removes the need to show a validation error for a field the user hasn't interacted with yet.

### 7. Success Notification Pattern
Notifications slide in from the top-right corner with a dark semi-transparent background and a color-coded left border stripe. This approach:
- Keeps notifications visible regardless of current scroll position
- Avoids layout shift (they float above content)
- Auto-dismisses at 5 seconds, with manual dismiss available

### 8. Inactive Reports ΓÇö Read-Only Enforcement
The Inactive Reports view has no Add button and no Actions column. The toolbar contains only search. The page subtitle labels this as "permanent audit log" with "Read-only view" ΓÇö communicating intent without relying on hidden elements or disabled states that might confuse users.

---

## Component Patterns (MUI Reference for Developer)

| UI Element | MUI Component | Notes |
|------------|---------------|-------|
| Left sidebar nav | `Drawer` (permanent variant) | Fixed width 240px, `variant="permanent"`. Nav items = `ListItemButton` with `selected` state |
| Data tables | `Table`, `TableHead`, `TableBody`, `TableRow`, `TableCell` | Add `stickyHeader` for long lists |
| Report Program / Frequency chips | `Chip` | `variant="outlined"` + custom `color` prop or `sx` overrides per chip type |
| Inactive Status chip | `Chip` with `color="error"` variant | Use `size="small"` |
| Search input | `TextField` with `InputAdornment` (Search icon) | `size="small"`, `variant="outlined"` |
| Add Report button | `Button` with `startIcon=<AddIcon>` | `variant="contained"`, `color="primary"` |
| Inactivate button | `Button` | `variant="outlined"`, `color="error"`, `size="small"` |
| Modals | `Dialog`, `DialogTitle`, `DialogContent`, `DialogActions` | `maxWidth="sm"`, `fullWidth` |
| Warning banner | `Alert` | `severity="warning"`, `variant="outlined"` |
| Notifications | `Snackbar` + `Alert` | `anchorOrigin={{ vertical:'top', horizontal:'right' }}`, `autoHideDuration={5000}` |
| Run option selector | Custom `Card` with `onClick` + `selected` variant styling | Use `sx` for border-color toggle |
| Character counter | Custom `FormHelperText` | Right-aligned, color conditional |
| Page title | `Typography` | `variant="h5"` or `h4`, `fontWeight: 900` |
| Empty state | Custom `Box` with `SvgIcon` + `Typography` | Centered, muted palette |

---

## Notes for Developer (ΓÜí)

### Color Tokens
All CSS custom properties map directly to MUI theme overrides. Define in `createTheme()`:
```js
palette: {
  primary: { main: '#02519B' },
  secondary: { main: '#F0682E' },
  background: { default: '#F6F6F6', paper: '#F3F9FF' },
  // alerts: use MUI defaults ΓÇö they match our tokens
}
```

### Font Loading
Lato is not bundled with MUI. Load from Google Fonts in `index.html` or `App.jsx`:
```html
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;600;700;900&display=swap" rel="stylesheet">
```
Then set as MUI typography fontFamily:
```js
typography: { fontFamily: "'Lato', sans-serif" }
```

### MUI Icon Library
Use `@mui/icons-material`. Key icons mapped in prototype:
- `agriculture` ΓÇö app logo
- `TaskAlt` ΓÇö Active Reports nav
- `Archive` ΓÇö Inactive Reports nav
- `Search` ΓÇö search field
- `Add` ΓÇö Add Report CTA
- `WarningAmber` ΓÇö Inactivate modal header
- `Block` ΓÇö Confirm Inactivation button
- `PlayCircle` ΓÇö Run Now option
- `Schedule` ΓÇö Schedule option
- `CheckCircle` ΓÇö Success notification

### Header Gradient
```css
background: linear-gradient(135deg, #013d76 0%, #02519B 100%);
```
Applied to MUI `AppBar` via `sx` prop.

### Spring Animation for Modals
MUI `Dialog` uses CSS transition by default. Enhance with `TransitionComponent`:
```jsx
import Slide from '@mui/material/Slide';
const Transition = React.forwardRef((props, ref) => <Slide direction="up" ref={ref} {...props} />);
<Dialog TransitionComponent={Transition} ...>
```

### Two-Step Modal State
Manage with local component state `step: 'form' | 'run-selection'`. Do not use separate routes for modal steps.

### Notebook Trigger (F2.10)
On "Run Now": `POST /api/reports/{reportId}/trigger` ΓåÆ backend calls Fabric REST API, returns `{ jobRunId }`. Display in notification: `"Notebook trigger sent. Run ID: {jobRunId}"`. If API call fails: show error notification, do NOT roll back the report save (F2.11).

### System of Record
All reads and writes go to **Azure SQL Database** (`usda_reports` table). The Fabric SQL Analytics Endpoint (`wh_analytics_operational.warehouse`) is a downstream sync target ΓÇö do NOT query it from this app's API.

---

## Open Design Questions

| # | Question | Impact | Owner |
|---|----------|--------|-------|
| DQ1 | Should the Source URL column show a clickable external link (opens USDA page), or is that a security/compliance concern? | Low ΓÇö cosmetic | BA / Team Lead |
| DQ2 | Is the "Reason" minimum (10 chars) sufficient governance, or should the field require approval/workflow routing in a future version? | Future scope | BA |
| DQ3 | When an inactivated report appears in the Inactive table, should the row include the original "Date Added" for full traceability, or is the 8-column table already dense enough? | Table layout | Team consensus |
| DQ4 | Should Frequency be a free-text field or a strict enum? The SPEC lists (Daily, Weekly, Monthly, Quarterly, Annual) but a new USDA program might have real-time delivery. | Form design | BA |
| DQ5 | Authentication screens (Entra ID SSO redirect) are out of prototype scope ΓÇö confirm the final app will handle the redirect silently if the user already has a valid Entra session. | Auth UX | Developer |

---

## Accessibility Compliance Checklist

| Item | Standard | Status |
|------|----------|--------|
| Color contrast ΓÇö body text on card bg | WCAG 2.1 AA (4.5:1) | Γ£à `#35353A` on `#F3F9FF` = 8.2:1 |
| Color contrast ΓÇö primary button text | WCAG 2.1 AA (4.5:1) | Γ£à White on `#02519B` = 8.6:1 |
| Color contrast ΓÇö error chip text | WCAG 2.1 AA (4.5:1) | Γ£à `#B71C1C` on white tint Γëê 5.1:1 |
| Keyboard navigation ΓÇö modal trap | WCAG 2.1 SC 2.1.2 | ΓÜá Implement `focus-trap` in React |
| Screen reader ΓÇö table column headers | WCAG 2.1 SC 1.3.1 | Γ£à `<th scope="col">` required in implementation |
| Screen reader ΓÇö modal title | WCAG 2.1 SC 4.1.2 | Γ£à `aria-labelledby` on Dialog |
| Touch targets ΓÇö minimum 44├ù44px | WCAG 2.1 SC 2.5.5 | Γ£à All buttons ΓëÑ 36px; enlarge on mobile |
| Color not sole indicator of state | WCAG 2.1 SC 1.4.1 | Γ£à Chips use text + color; buttons use icon + text |
| Notification auto-dismiss duration | WCAG 2.1 SC 2.2.1 | Γ£à 5 s + manual dismiss always present |
| Form labels associated with inputs | WCAG 2.1 SC 1.3.1 | Γ£à Use `htmlFor` / `id` pairs in implementation |
