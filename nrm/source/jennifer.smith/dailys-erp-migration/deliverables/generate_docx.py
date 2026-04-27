"""Generate the Daily's ERP Migration Assessment as a formatted Word document — v3."""
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

doc = Document()

style = doc.styles["Normal"]
style.font.name = "Calibri"
style.font.size = Pt(11)
style.paragraph_format.space_after = Pt(6)

for level in range(1, 4):
    hs = doc.styles[f"Heading {level}"]
    hs.font.color.rgb = RGBColor(0x1F, 0x3A, 0x5F)

def add_table(headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Light Grid Accent 1"
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = h
        for p in cell.paragraphs:
            for r in p.runs:
                r.bold = True
                r.font.size = Pt(9)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = str(val)
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(9)
    return table

def bullets(items):
    for item in items:
        doc.add_paragraph(item, style="List Bullet")

def bold_para(label, text):
    p = doc.add_paragraph()
    run = p.add_run(label)
    run.bold = True
    p.add_run(text)

# ====== TITLE ======
title = doc.add_heading("Daily\u2019s ERP Migration \u2014 Assessment Document", level=0)
title.alignment = WD_ALIGN_PARAGRAPH.CENTER

doc.add_paragraph("")
meta = [
    ("Project:", " Daily\u2019s Modernization \u2014 M3 \u2192 JD Edwards + P2P (Azure)"),
    ("Status:", " Discovery / Assessment"),
    ("Created:", " April 1, 2026"),
    ("Last Updated:", " April 1, 2026"),
    ("Sources:", ""),
]
for label, value in meta:
    p = doc.add_paragraph()
    p.add_run(label).bold = True
    if value:
        p.add_run(value)

sources = [
    "Initial discussion meeting transcript \u2014 March 31, 2026 (Jennifer Smith, Rebecca Sullivan, Tim)",
    "Daily\u2019s Five Year Plan \u2014 EP Edits (Jan 2023)",
    "JDE vs. M3 Options for Daily\u2019s (July 2024)",
    "Slides from JDE Assessment for Daily\u2019s (Grant Thornton)",
    "Dailys Transformation Options Document (Tammy Ault, Oct 2025)",
    "Options Compared spreadsheet",
    "System Choices \u2014 SBF and DPM spreadsheet",
    "Discussion Diagram for Daily\u2019s AP/GL/Procurement/Maintenance in JDE (Visio export)",
    "Seaboard Manufacturing CAT2\u2013M3 Specification v0.5",
    "Daily\u2019s Transformation Capability-System Mapping (Enterprise Architecture)",
]
bullets(sources)

doc.add_page_break()

# ====== 1. EXECUTIVE SUMMARY ======
doc.add_heading("1. Executive Summary", level=1)
doc.add_paragraph(
    "Daily\u2019s currently runs on M3 ERP, which is approaching end-of-life. The decision has been made "
    "to migrate everything off M3 using a Big Bang approach (Daily\u2019s preference). Financial modules "
    "(GL, AP, Procurement, Maintenance) will move to JD Edwards. Order-to-cash, manufacturing, "
    "logistics, and inventory functions will move to a modernized version of the P2P platform \u2014 "
    "though which version and how it integrates with the existing Foods P2P is a key open question."
)
doc.add_paragraph(
    "This assessment project is intended to provide clarity on scope, process differences between "
    "Daily\u2019s and Foods, and realistic planning for execution in 2028, with prep work in 2027. "
    "The immediate deadline is August 2026 to identify any 2027 budget requirements."
)

# ====== 2. CURRENT-STATE ERP FOOTPRINT ======
doc.add_heading("2. Current-State ERP Footprint", level=1)
doc.add_paragraph(
    "Note: A Mermaid system diagram is available in the Markdown version of this document. "
    "The diagram shows all system-to-system integration flows including M3 \u2194 CAT2 (via ION), "
    "M3 \u2194 Mercury Gate, EDI flows, and manual process feeds."
)

doc.add_heading("Current-State System Layout", level=2)
add_table(
    ["System", "Daily\u2019s Capabilities", "Foods Capabilities"],
    [
        ["M3", "AP, GL, AR, Inventory, Fixed Assets, Costing, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Manufacturing, EDI, Customer PO", "(Foods does not use M3)"],
        ["CAT2", "Manufacturing, Inventory, PO Receiving", "Manufacturing, Inventory, PO Receiving"],
        ["JDE", "(not yet)", "AP, GL, AR, Inventory, Fixed Assets, Costing, Proc & Maint, PO Receiving, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr"],
        ["OMS", "(not used by Daily\u2019s)", "Invoicing, Credit Check, Dist Orders, Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Inventory, Costing, EDI, Customer PO, 3PL"],
        ["Mercury Gate", "Manage Loads", "Manage Loads"],
        ["iSuites", "(planned \u2014 Fixed Assets)", "Fixed Assets"],
        ["Carlisle", "(not yet)", "Manufacturing, Inventory"],
        ["P2P", "(not yet)", "(not yet \u2014 future state)"],
    ],
)
doc.add_paragraph("")
bold_para("Key observation: ", "Daily\u2019s is entirely on M3 + CAT2 + MG today. Foods is on JDE + OMS + CAT2/Carlisle + MG. The two entities share almost no systems currently.")

doc.add_heading("Infor M3 (Primary ERP)", level=2)
bullets([
    "Financials \u2014 General Ledger, Accounts Payable, Accounts Receivable",
    "Item Master & Cost Tracking \u2014 item definitions, cost buildup",
    "Product Data Management \u2014 BOM definitions, formulas",
    "Sales Order Processing \u2014 order entry, order management",
    "Procurement \u2014 purchase orders, vendor management, 3-way match",
    "Manufacturing Work Orders \u2014 creation of MOs, print flag triggers send to CAT2",
    "Inventory Management \u2014 issues, adjustments, balances, stock close",
    "Ship Confirmation \u2014 shipment confirmation back from CAT2/logistics",
    "Fixed Assets \u2014 currently on iSuites (same as SBF); knowledge risk: Angie who manages iSuites retired July 2024",
])

doc.add_heading("CAT2 (Shop Floor / WMS)", level=2)
bullets([
    "Item Master \u2014 separate item master (duplication with M3)",
    "Inventory Quantity Tracking \u2014 system of record for all inventory",
    "Work Order Processing \u2014 receives MOs from M3, executes production",
    "Shipment Preparation \u2014 pick/pack/ship",
    "Process Automation \u2014 scanning, handhelds",
    "Integration with M3 via ION middleware (BODs, MEC mappings)",
    "Catch-weight handling (5-decimal precision in CAT2, variable in M3)",
    "Serialization at case/product level",
    "Production issue/report transactions sent to M3 on 5-minute batch schedule",
])

doc.add_heading("Mercury Gate (Transportation)", level=2)
bullets([
    "Daily\u2019s uses Mercury Gate for transportation/logistics management",
    "M3 sends orders to be tied to loads; load info & confirmations sent back to M3",
    "Moved to MG as of Q4 2024",
])

doc.add_heading("Manual / Outside Core Systems", level=2)
bullets([
    "Cost and Price Calculation \u2014 handled manually",
    "Production Planning and Scheduling \u2014 spreadsheets, not using M3 planning",
    "Build / Pick Load Sheet \u2014 manual process",
    "Cost and Sales Analysis \u2014 outside ERP",
])

doc.add_heading("Gaps in Current Systems", level=2)
bullets([
    "Quality Assurance (available in upgraded CAT2)",
    "Material Requirements Planning / MRP",
    "Commitment Tracking",
    "Manufacturing Routings",
    "Multi-level or process BOMs",
    "Item Reclassification (available in upgraded CAT2)",
])

doc.add_heading("Key Integration Details (CAT2 \u2194 M3)", level=2)
bullets([
    'MOs trigger from M3 to CAT2 when the "Print" flag is set',
    "ION filters route MOs to the correct CAT2 facility",
    "Production Issues: CAT2 \u2192 M3 (ingredient consumption, excludes packaging \u2014 backflushed in M3)",
    "Production Reports: CAT2 \u2192 M3 (finished goods output, including by-products)",
    "Un-issue/un-report supported while MO is open in M3",
    "CAT2 manufacture date = M3 pack date (used for expiration calculation)",
    "Overruns handled via CAT2 MTI module; CAT2-created MOs get facility prefix (e.g., MSL1234)",
    "Physical inventory reconciliation: CAT2 sends counts to M3 via custom SBD_ItemInventory BOD",
    "Scope includes both Seaboard Foods and Daily\u2019s divisions",
])

doc.add_heading("Discovery Questions (from Phases v4)", level=2)
doc.add_paragraph("The following should be used as an interview guide during assessment workshops:")
for area, questions in [
    ("Procurement (MRO, packaging, ingredients, other):", ["PO entry \u2014 which system?", "PO approval \u2014 which system?", "PO receipts / reversals \u2014 which system?"]),
    ("Manufacturing:", ["Mfg work order entry", "Mfg inventory issues", "Mfg inventory completions", "WO labor reporting / backflush", "Scrap"]),
    ("Inventory:", ["Adjustments", "Transfers (in-plant and between plants)", "On-hand balances"]),
    ("Product Data Management:", ["BOMs", "Routers", "Item costing"]),
    ("Distribution:", ["EDI", "Sales order entry", "Pricing", "Pick/Pack/Ship", "Transportation"]),
    ("Equipment Maintenance:", ["MRO inventory issues", "Labor tracking", "Preventive maintenance schedules", "Maintenance work order entry and processing", "Model WO setup and maintenance"]),
    ("Cross-cutting:", ["For processes in CAT2, is data interfaced to M3?", "Is reporting in M3, CAT2, or both?", "Future plans to replace CAT2 with Cloud Inventory?", "Item Master data normalization needed against JDE dataset?"]),
]:
    bold_para(area, "")
    bullets(questions)

doc.add_page_break()

# ====== 2C. TARGET FINAL STATE ======
doc.add_heading("2C. Target Final State (from Phases v4)", level=1)
doc.add_paragraph("In the final state, Daily\u2019s operates on 5 systems (M3 and OMS are eliminated):")
add_table(
    ["System", "Daily\u2019s Final State", "Foods Final State"],
    [
        ["JDE", "AP, GL, Proc & Maint, Fixed Assets (via iSuites)", "AP, GL, Proc & Maint, Fixed Assets (via iSuites)"],
        ["P2P", "Sales Order, Sales History, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Invoicing, Credit Check, Dist Orders, AR, Costing, Mfg Planning, EDI, Customer PO, 3PL", "Sales Order, Sales History, PPA/Mfg Planning, Pricing, Accrual Pgms, Freight Mngt, Claims, Customer Mstr, Item Mstr, Invoicing, Credit Check, Dist Orders, AR, Costing, WIM/Inv, EDI, Customer PO, 3PL"],
        ["CAT2", "Manufacturing, Inventory, PO Receiving", "(replaced by Carlisle)"],
        ["Carlisle", "(not used)", "Manufacturing, Inventory, PO Receiving"],
        ["Mercury Gate", "Manage Loads", "Manage Loads"],
        ["iSuites", "Fixed Assets", "Fixed Assets"],
        ["M3", "ELIMINATED", "N/A"],
        ["OMS", "N/A", "ELIMINATED"],
    ],
)
doc.add_paragraph("")
bullets([
    "P2P becomes the dominant system for both Daily\u2019s and Foods",
    "JDE is financials + procurement only (AP, GL, Procurement, Maintenance)",
    "CAT2 stays for Daily\u2019s shop floor; Carlisle stays for Foods",
    "Mercury Gate continues for transportation/load management",
    "Mfg Planning / PPA moves to P2P for both entities",
    'AR, Invoicing, Credit Check all move to P2P (enables "one invoice")',
    "Customer Master and Item Master consolidated in P2P (enterprise-wide)",
])

doc.add_heading("9-Phase Migration Summary", level=2)
add_table(
    ["Phase", "Key Daily\u2019s Changes"],
    [
        ["Step 1", "Daily\u2019s loads move to Mercury Gate; Foods Claims/WIM/PPA to P2P"],
        ["Phase 2", "Daily\u2019s AP/GL to JDE; Proc & Maint to JDE; Fixed Assets to iSuites; PO Receiving to JDE"],
        ["Phase 3", "Daily\u2019s MFG Planning begins; Carlisle comes online for Foods"],
        ["Phase 4", "Daily\u2019s AR/Invoicing to P2P; Claims to P2P"],
        ["Phase 5", "Daily\u2019s Sales Order, Pricing, Accrual Pgms, Credit Check, Costing to P2P"],
        ["Phase 6", "Daily\u2019s Mfg Orders to P2P; Distribution Orders; Freight Mngt to P2P"],
        ["Phase 7", "Daily\u2019s Claims to P2P; remaining M3 capabilities removed"],
        ["Phase 8-9", "M3 fully decommissioned; final cleanup and stabilization"],
    ],
)

doc.add_page_break()

# ====== 2B. CAPABILITY-SYSTEM MAPPING ======
doc.add_heading("2B. Capability-System Mapping (Enterprise Architecture)", level=1)
doc.add_heading("System Responsibility Matrix (Current \u2192 End State)", level=2)
doc.add_paragraph("S = Seaboard Foods/STF/Triumph, D = Daily\u2019s, S/D = both")
add_table(
    ["Capability", "Current State Owner(s)", "End State Owner(s)", "Notes"],
    [
        ["Purchase \u2014 Create PO (MFG)", "JDE (S), CAT2 (D?), M3 (D)", "JDE (S/D)", "Daily\u2019s POs consolidate to JDE"],
        ["Purchase \u2014 Create PO (Non-MFG)", "JDE (S), CAT2 (D?), M3 (D)", "JDE (S/D)", ""],
        ["Purchase \u2014 PO MFG Visibility", "JDE (S), CAT2 (D)", "JDE (S/D), CAT2 (D)", "CAT2 retains visibility"],
        ["Purchase \u2014 PO Non-MFG Visibility", "JDE (S), CAT2 (D)", "JDE (S/D)", ""],
        ["Purchase \u2014 Create PO Copack", "JDE (S), OMS (S)", "JDE (S/D)", ""],
        ["Purchase \u2014 PO Visibility Copack", "JDE (S), OMS (S)", "JDE (S/D), P2P (S/D)", ""],
        ["Receive \u2014 MFG Items", "JDE (S), CAT2 (D)", "JDE (S), CAT2 (D?)", "Receiving stays split"],
        ["Receive \u2014 Non-MFG Items", "JDE (S), M3 (D)", "JDE (S/D)", "Consolidated in JDE"],
        ["Receive \u2014 Copack", "JDE (S), Carlisle (S)", "JDE (S), CAT2 (D?)", ""],
        ["Inv Visibility \u2014 MFG Items", "JDE (S), CAT2 (D), M3 (D)", "JDE (S/D), CAT2 (D)", ""],
        ["Inv Visibility \u2014 Copack", "JDE/CAT2/Carlisle/OMS/WIM/M3", "JDE (S/D), CAT2 (D), P2P (S/D)", "Most complex \u2014 6 systems"],
        ["Inv Visibility \u2014 FG/Dist/Return/WIP", "CAT2/Carlisle/OMS/WIM/M3", "CAT2 (D), Carlisle (S), P2P (S/D)", "M3 eliminated"],
        ["Inv Visibility \u2014 Non-MFG", "JDE (S), M3 (D)", "JDE (S/D)", ""],
        ["Inventory Management", "Same as visibility", "Same pattern", ""],
    ],
)

doc.add_page_break()

# ====== 3. MIGRATION DIRECTION ======
doc.add_heading("3. Migration Direction", level=1)
add_table(
    ["Component", "Current System", "Target System", "Confidence"],
    [
        ["GL, AP, Financials", "M3", "JD Edwards", "High"],
        ["Accounts Receivable", "M3", "P2P (shared with Foods)", "High"],
        ["Procurement", "M3", "JD Edwards", "High"],
        ["Maintenance", "M3", "JD Edwards", "High"],
        ["Fixed Assets", "iSuites", "iSuites (same as SBF)", "Medium"],
        ["Order to Cash", "M3 + AS400/P2P", "P2P (modernized) \u2014 version TBD", "Medium"],
        ["Shipping & Logistics", "M3 + Mercury Gate", "P2P + Mercury Gate", "Medium"],
        ["Inventory Management", "M3 + CAT2", "P2P (modernized)", "Medium"],
        ["Production Planning", "M3 (underutilized) + spreadsheets", "TBD \u2014 not on P2P roadmap yet", "Low"],
        ["Manufacturing / BOM", "M3 (MOs) + CAT2 (execution)", "P2P PPA or rebuild", "Low"],
        ["Quality / Production", "Cat Squared", "Staying or \u2192 Carlisle", "Low"],
        ["Shop Floor / WMS", "CAT2", "Carlisle (GT rec) or upgraded CAT2", "Medium"],
        ["Customer Master", "M3", "P2P Enterprise Customer Master", "High"],
        ["Item Master", "M3 + CAT2 (duplicated)", "P2P Enterprise Item Master", "High"],
        ["EDI", "M3 (being redone)", "Orderful", "Medium"],
        ["Invoicing", "M3", "P2P Suite (one invoice)", "High"],
        ["Credit Check", "M3", "P2P Suite", "Medium"],
        ["Claims", "Unknown", "P2P Suite Claims", "Medium"],
        ["Pricing / Costing", "M3 + manual", "P2P Pricing + P2P Costing", "Medium"],
        ["Freight Management", "M3", "P2P Freight Management", "Medium"],
    ],
)

# ====== 4. BUSINESS CONTEXT ======
doc.add_heading("4. Business Context", level=1)
bullets([
    "Ownership: Daily\u2019s is 50/50 joint venture \u2014 Triumph + Seaboard Foods (same as STF)",
    "Plants: 3 locations (Salt Lake City area, St. Joe area, 3rd unconfirmed)",
    "Product type: Cured/processed meat (primarily bacon) \u2014 traditional BOM, not hog disassembly",
    "Production model: Made-to-order; significantly simpler than Foods",
    "Shelf life: Long (cured products) \u2014 enables end-of-week batch shipping pattern",
    "Exports: Minimal to none; what exists may route through Foods",
    "3PL EDI: None (simplifies logistics integration)",
    "Pricing: Single market (belly/bacon), weekly price sheets uploaded by Helen into M3, cents-per-pound",
    "Company field: Purva built company distinction into most P2P tables",
])

# ====== 5. CRITICAL PROCESS DIFFERENCES ======
doc.add_heading("5. Critical Process Differences \u2014 Daily\u2019s vs Foods", level=1)
add_table(
    ["Area", "Foods", "Daily\u2019s", "Impact"],
    [
        ["Order timing", "Last-minute orders, produce & ship quickly", "Orders finalized early in week, staging starts Monday", "High"],
        ["Manufacturing", "Disassembly (hog \u2192 primal cuts), variable yield", "Traditional BOM assembly, made-to-order", "High"],
        ["Shelf life", "Short (fresh), 3 days matters", "Long (cured bacon), days don\u2019t matter", "Medium"],
        ["Pricing", "Multiple markets, complex factors across carcass", "One market (belly), weekly price sheets", "Medium"],
        ["Warehouse / 3PL", "Tightly integrated with Carlisle, 3PL EDI", "No 3PL EDI, simpler warehouse needs", "High"],
        ["Company hierarchy", "3 companies, product ownership tied to company", "3 plants, autonomy unclear", "Medium"],
        ["Exports", "Significant export business", "Minimal / none", "Low"],
        ["Claims", "Full module with approval workflow", "Unknown \u2014 may not exist formally", "Medium"],
    ],
)

# ====== 6. ONE ORDER ONE TRUCK ONE INVOICE ======
doc.add_heading('6. "One Order, One Truck, One Invoice" Vision', level=1)
doc.add_paragraph("McLean\u2019s long-term business vision, raised again in recent leadership conversations.")
bullets([
    "90% of the need is Foods virtual warehouse consolidation \u2014 not a Daily\u2019s issue",
    "Only ~10% involves Daily\u2019s crossover",
    '"One truck" is the constraint breaker \u2014 geographically impractical in most cases',
    "St. Joe location most feasible for combined shipments",
    "Current OMS is a fulfillment system, not an ordering system (Purva\u2019s framing)",
    "Physical and manual process differences are the real blockers",
])
bold_para("Assessment role: ", "Document constraints clearly, present to business for their decision.")

# ====== 7. ARCHITECTURE & TRANSFORMATION OPTIONS ======
doc.add_heading("7. Architecture & Transformation Options", level=1)

doc.add_heading("7A. P2P Integration Approach (March 2026)", level=2)
bold_para("Option A \u2014 Retrofit into Foods P2P: ", "Code built from Foods perspective; no Daily\u2019s hooks; dual testing required. Risk: High.")
bold_para("Option B \u2014 Separate Daily\u2019s P2P (Jennifer\u2019s lean): ", 'Same platform, separate codebase. Ontology handles connections. "Way less complicated."')
bold_para("Option C \u2014 Force into OMS: ", '"Makes me the most nervous." Highest integration risk.')
doc.add_paragraph("No decision made \u2014 assessment must inform this choice.")

doc.add_heading("7B. JDE Options (Grant Thornton, July 2024)", level=2)
add_table(
    ["Option", "Description", "Duration", "Cost"],
    [
        ["1 \u2014 Partial JDE", "GL, AP, Procurement, Inv, Maint in JDE; leave Mfg/Sales/Transport in M3", "15-18 months", "$1.8-2.0M"],
        ["2 \u2014 Stay on M3", "No change", "N/A", "N/A"],
        ["3 \u2014 Full JDE + CAT2", "All processes in JDE; keep CAT2 for shop floor", "11-12 months", "$2.2-2.4M"],
        ["4 \u2014 Full JDE + CI", "All in JDE; replace CAT2 with Cloud Inventory", "10-11 months", "$2.0-2.2M"],
    ],
)
doc.add_paragraph("Costs exclude licensing. GT recommended Option 3 (upgraded CAT2 + JDE).")

doc.add_heading("7C. Transformation Sequencing (Tammy Ault, Oct 2025)", level=2)
add_table(
    ["Option", "Approach", "Verdict"],
    [
        ["1", "Parallel backlogs for Foods and Daily\u2019s", "Fastest; highest resource demand"],
        ["2 (Rec)", "Daily\u2019s after Foods per module (same team)", "Best knowledge transfer; \u201cjump start\u201d"],
        ["3", "Complete Foods first, then Daily\u2019s", "Focused; longest Daily\u2019s timeline; M3 EOL risk"],
        ["4", "Stand up EA team for conceptual documentation", "Preserves Foods focus; backlog delayed post-2029"],
    ],
)

doc.add_heading("7D. Phased Migration Groupings (System Choices)", level=2)
add_table(
    ["Group", "Components", "Key Dependencies"],
    [
        ["1", "Proc & Maint (Foods done); WIM; PPA; Claims; Daily\u2019s \u2192 MG", "Foods already completed for SBF"],
        ["2", "Customer/Item Master; Daily\u2019s GL/AP \u2192 JDE; FA \u2192 iSuites; Proc & Maint \u2192 JDE", "Master data prerequisite for AR/Invoicing"],
        ["3", "AR/Invoicing \u2192 P2P; Credit Check \u2192 P2P", "Requires Master data + AP/GL in JDE"],
        ["4", "SOS \u2192 P2P; Costing; Accruals; Pricing; Claims \u2192 P2P", "Longest effort; sales history moves with SOS"],
        ["5", "Freight Mngt \u2192 P2P; Distribution Orders \u2192 P2P", "Freight allocation, GL posting"],
        ["6", "Mfg Orders \u2192 P2P PPA; WIM for Daily\u2019s", "P2P PPA must be ready"],
        ["7", "M3 off; OMS off", "End state; consider CAT2 \u2192 Carlisle"],
    ],
)

doc.add_page_break()

# ====== 8. TIMELINE & CONSTRAINTS ======
doc.add_heading("8. Timeline & Constraints", level=1)
add_table(
    ["Milestone", "Target Date", "Notes"],
    [
        ["Initial discussion", "March 31, 2026", "Done"],
        ["Assessment scope & outline", "April 2026", "Jennifer to produce"],
        ["2027 budget items identified", "August 2026", "HARD DEADLINE"],
        ["Assessment completion", "Rest of 2026", "Formal assessment project"],
        ["Damco work (Foods P2P)", "In progress", "TMS finishing July 2028"],
        ["2027", "2027", "Detailed planning"],
        ["2028", "2028", "Execution starts; could overlap HPS"],
    ],
)
doc.add_paragraph("History: 4+ years of starts and stops. Doug wants a real plan this time.")

# ====== 9. PEOPLE & ROLES ======
doc.add_heading("9. People & Roles", level=1)
add_table(
    ["Person", "Role / Relevance"],
    [
        ["Jennifer Smith", "IT leadership; driving assessment"],
        ["Rebecca Sullivan", "Business Analyst"],
        ["Tim Wikle", "Legacy systems/architecture knowledge; AS400/Daily\u2019s history"],
        ["Doug Engleman", "Leadership; wants to see a plan after 4 years of fits/starts"],
        ["Jennifer Davis", "Project manager \u2014 will be brought in after scope is defined"],
        ["Earl Jacobs", "Enterprise Architect"],
        ["Frank Keleman", "Director Enterprise Architect"],
        ["David Blood", "Business Analyst"],
        ["Kevin Brown", "Business Analyst"],
        ["Helen Craw", "Daily\u2019s SME"],
        ["Tammy Ault", "Sr Solution Delivery Manager"],
        ["Angie Childs", "Corporate JDE Admin; iSuites/Fixed Assets knowledge"],
        ["Grant Thornton", "External consultants; JDE Implementation Partner"],
    ],
)

# ====== 10. DOCUMENTATION & TOOLS ======
doc.add_heading("10. Documentation & Tools", level=1)
add_table(
    ["Item", "Status"],
    [
        ["Prior Daily\u2019s docs (GT, OMS transition, Visios)", "SharePoint \u2192 Enterprise Planning \u2192 Daily\u2019s"],
        ["Five Year Plan (Jan 2023)", "Platform timeline through 2026-2027"],
        ["JDE vs. M3 Options (July 2024)", "4 options evaluated by GT with costs/timelines"],
        ["JDE Assessment Slides (GT)", "Current/planned ERP footprint"],
        ["Transformation Options (Tammy Ault)", "4 sequencing options; Option 2 recommended"],
        ["Options Compared spreadsheet", "Risk/benefit matrix"],
        ["System Choices \u2014 SBF and DPM", "7-group phased plan with dependencies"],
        ["AP/GL/Procurement Discussion Diagram", "Future-state M3\u2192JDE data flows"],
        ["CAT2-M3 Spec v0.5", "Detailed mfg integration spec"],
        ["Capability-System Mapping", "3-sheet workbook: responsibility matrix"],
        ["Daily\u2019s Phases v4 (PDF)", "20 pages: current state, 9 phases, discovery Qs"],
        ["Damco to-be docs", "Per module as builds complete; no as-is docs"],
        ["Damco pseudo code", "In Revit IT tools; specific scenarios only"],
        ["X Analysis", "Pulls business rules from Synon/RPG on AS400"],
        ["AS400 P2P codebase", "~7M lines of Synon/RPG"],
        ["AI code analysis", "POC needed"],
    ],
)

# ====== 11. GAPS ======
doc.add_heading("11. Gaps \u2014 What Is Unknown", level=1)
doc.add_paragraph("See separate GAPS.md document for the full gaps register (23 items).")

# ====== 12. ACTION ITEMS ======
doc.add_heading("12. Action Items", level=1)
doc.add_paragraph("See separate ACTION-ITEMS.md document for the full action items register (9 items).")

# ====== 13. ASSESSMENT PROCESS AREAS ======
doc.add_heading("13. Assessment Process Areas", level=1)
doc.add_paragraph("For each area, document: (1) How it works today, (2) How it differs from Foods, (3) Where it should land, (4) Key risks.")

doc.add_heading("JD Edwards Track", level=2)
bullets(["General Ledger", "Accounts Payable", "Procurement", "Maintenance", "Fixed Assets (iSuites \u2014 confirm approach)"])

doc.add_heading("P2P / Custom Build Track", level=2)
bullets([
    "Order Management / Order to Cash", "Sales Order System (SOS)", "Pricing & Sales Programs",
    "Costing", "Accrual Programs", "Shipping & Logistics", "Distribution Orders (DOS)",
    "Freight Management", "Inventory Management", "Warehouse Management (WIM)",
    "Production Planning & BOM (PPA)", "Invoicing & Accounts Receivable", "Credit Check",
    "Fees & Payments", "Customer Claims", "Enterprise Customer Master", "Enterprise Item Master",
])

doc.add_heading("Shop Floor / Manufacturing Execution", level=2)
bullets([
    "CAT2 upgrade vs. Carlisle replacement",
    "CAT2 \u2194 target system integration (currently ION/BOD-based)",
    "Quality Assurance capability (not in current CAT2)",
    "MRP / Requirements Planning (not available today)",
])

doc.add_heading("Cross-Cutting Concerns", level=2)
bullets([
    "Company Hierarchy & Multi-Entity Structure",
    "Historical Data Migration vs. Fabric Archival",
    "EDI (Customer) \u2014 Orderful Integration",
    '"One Order, One Truck, One Invoice" Vision',
    "Cat Squared vs Carlisle Decision",
    "Integration Architecture (P2P \u2194 JDE \u2194 CAT2/Carlisle \u2194 Mercury Gate)",
    "USDA / MPR Compliance Integrations",
    "Data Conversion \u2014 M3 to JDE",
    "Inventory Costing Model (lot vs. location level mismatch)",
])

doc.add_paragraph("")
p = doc.add_paragraph()
p.add_run("This is a living document. Update as gaps are filled and decisions are made.").italic = True

# ====== SAVE ======
out = r"c:\Users\Jennifer.smith\source\repos\JSProject\deliverables\dailys-erp-migration\Dailys ERP Migration - Assessment.docx"
doc.save(out)
print(f"Document saved to: {out}")
