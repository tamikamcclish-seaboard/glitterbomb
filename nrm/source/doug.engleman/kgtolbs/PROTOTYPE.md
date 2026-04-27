# PROTOTYPE.md — Canada KG → LBS Order Management PoC

**Version:** 1.0  
**Date:** April 13, 2026  
**Status:** Draft — Pending Approval  
**Author:** 🎨 Designer  

---

## 1. Screen Inventory

| # | Screen | Purpose | User Journey |
|---|--------|---------|-------------|
| S1 | Dashboard | Quick conversion calculator, precision selector, recent orders overview | UJ-1 |
| S2 | New Order | Enter order lines with kg input, real-time lb conversion, quantity entry | UJ-2 |
| S3 | Order Review | Read-only order summary showing both KG and LB, totals, export buttons | UJ-3, UJ-4 |
| S4 | Export | Document format selection and download (Excel, Word, PDF) | UJ-4 |
| S5 | EDI Output | Formatted EDI 855 and EDI 810 text display with download | UJ-5, UJ-6 |
| S6 | Settings | Default precision configuration, conversion factor reference | UJ-1 |

---

## 2. User Flow

```
                    ┌─────────────────┐
                    │   S1 Dashboard  │
                    │  (Entry Point)  │
                    └────────┬────────┘
                             │ Start New Order
                    ┌────────▼────────┐
                    │  S2 New Order   │
                    │  Enter items    │
                    │  + kg weights   │
                    └────────┬────────┘
                             │ Complete Order
                    ┌────────▼────────┐
                    │ S3 Order Review │◄──── Back
                    │  Both KG + LB  │
                    └───┬────────┬───┘
                        │        │
               ┌────────▼───┐  ┌─▼──────────────┐
               │  S4 Export │  │  S5 EDI Output  │
               │ xlsx/docx  │  │  EDI 855 + 810  │
               │    /pdf    │  │                 │
               └────────────┘  └─────────────────┘

 S6 Settings accessible from sidebar at any time
```

---

## 3. Screen Wireframes

### S1 — Dashboard (Desktop)

```
┌─────────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management           [Settings ⚙]              │
├──────────────┬──────────────────────────────────────────────────┤
│              │  DASHBOARD                                        │
│  ◉ Dashboard │                                                   │
│  ○ New Order │  ┌──── Quick Conversion Calculator ─────────┐   │
│  ○ Order     │  │  Decimal Precision: ○4  ○6  ◉Full         │   │
│    Review    │  │                                            │   │
│  ○ Export    │  │  Weight (kg): [_____________]              │   │
│  ○ EDI       │  │  Weight (lbs): 0.0000000000  [precision ▼]│   │
│  ○ Settings  │  │  Formula: lbs = kg × 2.20462262185         │   │
│              │  └────────────────────────────────────────────┘   │
│              │                                                   │
│              │  ┌──── Recent Orders ──────────────────────┐     │
│              │  │  # | Customer          | Date  | Status │     │
│              │  │ ───┼──────────────────┼───────┼─────── │     │
│              │  │ 01 │ Northern Protein  │ Today │ Draft  │     │
│              │  └────────────────────────────────────────┘     │
└──────────────┴──────────────────────────────────────────────────┘
```

### S1 — Dashboard (Mobile)

```
┌──────────────────────────┐
│ ☰  KG→LBS Orders     ⚙  │
├──────────────────────────┤
│  Quick Conversion        │
│  Precision: 4 | 6 | Full │
│  ┌──────────────────┐    │
│  │ kg: [_________]  │    │
│  │ lbs: (auto)      │    │
│  └──────────────────┘    │
│  Recent Orders           │
│  ┌──────────────────┐    │
│  │ Northern Protein │    │
│  │ Draft — Today    │    │
│  └──────────────────┘    │
│  [+ New Order]           │
└──────────────────────────┘
```

---

### S2 — New Order (Desktop)

```
┌───────────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management                                        │
├──────────────┬────────────────────────────────────────────────────┤
│  ○ Dashboard │  NEW ORDER                                          │
│  ◉ New Order │                                                     │
│  ○ Review    │  Customer: [Northern Protein Inc. ▼]  Date: [__]   │
│  ○ Export    │  Precision: ○ 4 decimal   ○ 6 decimal   ◉ Full     │
│  ○ EDI       │                                                     │
│  ○ Settings  │  ┌─ Item# ─┬─ Description ──────┬─ Qty ─┬─ KG ──┬─ LBS (auto) ─┐
│              │  │ 80137   │ Pork Shoulder Blade │ [__]  │ 12.50 │ 27.5577827731 │
│              │  │ 80245   │ Pork Loin Centre Cut│ [__]  │  8.75 │ 19.2904479412 │
│              │  │ 80312   │ Pork Belly Skin-On  │ [__]  │  5.00 │ 11.0231131093 │
│              │  │ 80488   │ Ground Pork 90/10   │ [__]  │ 20.00 │ 44.0924524370 │
│              │  │ 80521   │ Pork Back Ribs      │ [__]  │  3.25 │  7.1650236011 │
│              │  │ 80634   │ Pork Tenderloin     │ [__]  │  1.80 │  3.9683207193 │
│              │  └─────────┴─────────────────────┴───────┴───────┴───────────────┘
│              │                                                     │
│              │  [+ Add Custom Item]         [Complete Order →]    │
└──────────────┴────────────────────────────────────────────────────┘
```

### S2 — New Order (Mobile)

```
┌──────────────────────────┐
│ ☰  New Order         ⚙  │
├──────────────────────────┤
│ Northern Protein Inc.    │
│ Apr 13, 2026             │
│ Precision: ◉Full         │
│ ┌────────────────────┐   │
│ │ 80137 Shoulder     │   │
│ │ Qty: [__] Kg:12.50 │   │
│ │ LBS: 27.5577827731 │   │
│ └────────────────────┘   │
│ ┌────────────────────┐   │
│ │ 80245 Pork Loin    │   │
│ │ Qty: [__] Kg: 8.75 │   │
│ │ LBS: 19.2904479412 │   │
│ └────────────────────┘   │
│ [Complete Order →]       │
└──────────────────────────┘
```

---

### S3 — Order Review (Desktop)

```
┌────────────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management                                         │
├──────────────┬─────────────────────────────────────────────────────┤
│  ○ Dashboard │  ORDER REVIEW           [Precision: Full ✓]         │
│  ○ New Order │                                                      │
│  ◉ Review    │  Customer: Northern Protein Inc.   Date: 2026-04-13  │
│  ○ Export    │  Order #: ORD-0001                                   │
│  ○ EDI       │                                                      │
│  ○ Settings  │  ┌──┬──────┬──────────────────┬───┬────────┬──────────┐
│              │  │  │Item# │Description       │Qty│KG      │LBS       │
│              │  ├──┼──────┼──────────────────┼───┼────────┼──────────┤
│              │  │  │80137 │Pork Shoulder Blade│ 2 │ 25.000 │55.115566 │
│              │  │  │80312 │Pork Belly Skin-On │ 3 │ 15.000 │33.069340 │
│              │  ├──┼──────┼──────────────────┼───┼────────┼──────────┤
│              │  │  │      │TOTALS            │   │ 40.000 │88.184906 │
│              │  └──┴──────┴──────────────────┴───┴────────┴──────────┘
│              │                                                      │
│              │  [↓ Excel]  [↓ Word]  [↓ PDF]  [Complete Order →]   │
└──────────────┴─────────────────────────────────────────────────────┘
```

---

### S4 — Export (Desktop)

```
┌────────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management                                     │
├──────────────┬─────────────────────────────────────────────────┤
│  ○ Dashboard │  EXPORT ORDER DOCUMENT                           │
│  ○ New Order │                                                  │
│  ○ Review    │  ┌──────────────┐ ┌──────────────┐ ┌──────────┐ │
│  ◉ Export    │  │   📊 Excel   │ │   📄 Word    │ │  📑 PDF  │ │
│  ○ EDI       │  │  .xlsx       │ │  .docx       │ │  .pdf    │ │
│  ○ Settings  │  │              │ │              │ │          │ │
│              │  │ Spreadsheet  │ │  Formatted   │ │  Print-  │ │
│              │  │ with all     │ │  order doc   │ │  ready   │ │
│              │  │ KG + LBS     │ │  both units  │ │  both    │ │
│              │  │ columns      │ │              │ │  units   │ │
│              │  │              │ │              │ │          │ │
│              │  │ [Download]   │ │ [Download]   │ │[Download]│ │
│              │  └──────────────┘ └──────────────┘ └──────────┘ │
└──────────────┴─────────────────────────────────────────────────┘
```

---

### S5 — EDI Output (Desktop)

```
┌────────────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management                                         │
├──────────────┬─────────────────────────────────────────────────────┤
│  ○ Dashboard │  EDI OUTPUT                                          │
│  ○ New Order │                                                      │
│  ○ Review    │  ┌─── EDI 855 — Order Acknowledgement ─────────┐   │
│  ○ Export    │  │ ISA*00*          *00*          *ZZ*SEABOARD  │   │
│  ◉ EDI       │  │ GS*PR*SEABOARD*NPI001*20260413*1200*1*X*004 │   │
│  ○ Settings  │  │ ST*855*0001                                  │   │
│              │  │ BAK*00*AC*PO-2026-001*20260413               │   │
│              │  │ PO1*1*2*LB*0*VC*80137                        │   │
│              │  │ MEA*WT*G*55.1155*LB                          │   │
│              │  │ MEA*WT*G*25.0000*KG                          │   │
│              │  │ ....                                         │   │
│              │  └──────────────────────────────────── [↓ 855] ┘   │
│              │                                                      │
│              │  ┌─── EDI 810 — Invoice ────────────────────────┐   │
│              │  │ ISA*00*          *00*          *ZZ*SEABOARD  │   │
│              │  │ ST*810*0001                                  │   │
│              │  │ BIG*20260413*INV-0001**PO-2026-001           │   │
│              │  │ ....                                         │   │
│              │  └──────────────────────────────────── [↓ 810] ┘   │
└──────────────┴─────────────────────────────────────────────────────┘
```

---

### S6 — Settings (Desktop)

```
┌──────────────────────────────────────────────────────────────┐
│  ■ KG→LBS Order Management                                   │
├──────────────┬───────────────────────────────────────────────┤
│  ○ Dashboard │  SETTINGS                                      │
│  ○ New Order │                                                │
│  ○ Review    │  Default Decimal Precision                     │
│  ○ Export    │  ○ 4 decimal places  (e.g. 27.5578)           │
│  ○ EDI       │  ○ 6 decimal places  (e.g. 27.557783)         │
│  ◉ Settings  │  ◉ Full precision    (e.g. 27.5577827731)     │
│              │                                                │
│              │  Conversion Factor (read-only)                 │
│              │  ┌────────────────────────────────────────┐   │
│              │  │  1 kg = 2.20462262185 lbs              │   │
│              │  └────────────────────────────────────────┘   │
│              │                                                │
│              │  [Save Settings]                               │
└──────────────┴───────────────────────────────────────────────┘
```

---

## 4. Component Library

| Component | Description | Used On |
|-----------|-------------|---------|
| `<Sidebar>` | Left navigation with active item highlighting | All screens |
| `<PrecisionSelector>` | Radio group: 4 / 6 / Full — triggers global recalc | S1, S2, S3, S6 |
| `<ConversionBadge>` | Small badge indicating active precision level | S2, S3, S5 |
| `<OrderLineItem>` | Table row: item#, desc, qty, kg, lbs (computed) | S2, S3 |
| `<TotalsRow>` | Summary row showing summed kg and lbs | S3 |
| `<ExportCard>` | Card with icon, description, download button | S4 |
| `<EdiPanel>` | Monospace scrollable panel with EDI text content | S5 |
| `<Toast>` | Temporary success/error notification overlay | All screens |
| `<ConversionCalculator>` | Standalone kg input → lbs output widget | S1 |
| `<ValidationMessage>` | Inline field error display | S2 |

---

## 5. Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| Precision change | Immediately recalculates ALL lb values on screen — no page reload |
| kg input (New Order) | Real-time conversion on every keystroke — lb column updates live |
| Zero / negative kg | Shows red validation message: "Weight must be a positive number" |
| Non-numeric kg | Shows red validation message: "Please enter a valid number" |
| Complete Order | Transitions to Order Review; order becomes read-only |
| Export buttons | Trigger download; show toast: "Export generated successfully" |
| EDI download | Trigger .edi file download; show toast: "EDI file ready for transmission" |
| Settings save | Show toast: "Default precision updated" |
| Sidebar navigation | Highlights active screen; persists precision state across navigation |

---

## 6. Accessibility Considerations

| Area | Requirement |
|------|-------------|
| **Keyboard navigation** | All interactive elements (inputs, buttons, radio groups) reachable and operable via Tab/Enter/Space |
| **Screen reader** | Precision selector labeled with ARIA; conversion results announced on change; toast notifications use `role="alert"` |
| **Color contrast** | Minimum 4.5:1 ratio for all body text against background; orange (#F0682E) used for accents only, not relied upon for conveying meaning alone |
| **Focus indicators** | Visible focus ring on all interactive elements |
| **Error messages** | Not conveyed by color alone — icons and text accompany all validation states |
| **Responsive** | All screens functional at 375px width (mobile) through 1440px+ (desktop) |

---

## 7. Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| OD-1 | Should precision selection persist across browser sessions (localStorage), or is session-only acceptable for the PoC? | Settings screen behavior |
| OD-2 | When exporting, should the precision be locked at export time, or re-read from the current selector? | Export module behavior |
| OD-3 | Should the EDI 855 and 810 appear on one screen (tabbed) or two separate screens? | Navigation structure |
| OD-4 | Should the order line table allow custom (non-seed) items to be added manually? | New Order screen scope |
| OD-5 | Does the invoice (EDI 810) need unit pricing in both CAD and USD, or CAD only? | EDI 810 segment content |
