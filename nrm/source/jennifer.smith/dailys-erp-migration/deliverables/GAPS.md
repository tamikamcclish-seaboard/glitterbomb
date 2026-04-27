# Daily's ERP Migration — Gaps

**Related:** [ASSESSMENT.md](ASSESSMENT.md)

What is currently unknown and must be resolved during the assessment.

| # | Gap | Priority | Who Could Answer |
|---|---|---|---|
| 1 | **Production planning** — How does Daily's plan production? What M3 functionality do they use vs. spreadsheets? What would they need in a new system? | High | Daily's plant ops |
| 2 | **Company hierarchy** — How should Daily's 3 plants map to company structure? Same product-ownership autonomy as Foods? Downstream effects on inventory, invoicing, AR? | High | Finance + Jennifer (master data) |
| 3 | **Claims process** — What does Daily's claims process look like today? Do they have a formal one? | Medium | Daily's customer service |
| 4 | **Pricing details** — How closely aligned are Daily's pricing/sales programs with Foods? How does Sales want to price Daily's products going forward? | High | Sales team |
| 5 | **Sales ownership** — Will Seaboard Foods take over sales & marketing for Daily's? How much of the selling process is in scope? | Medium | Sales leadership / McLean |
| 6 | **Cat Squared vs Carlisle** — Which QA/manufacturing execution system will Daily's use? Grant Thornton recommended upgraded CAT2 integrated with JDE; but Carlisle remains an option. | Medium | Daily's QA / leadership |
| 7 | **Historical data migration** — What M3 data must migrate vs. archived to Fabric for historical reporting? Includes master data, transactional data, and configuration. | Medium | Finance + Daily's ops |
| 8 | **EDI customers** — Which Daily's customers are EDI? Impact of redoing integrations (currently being redone for M3, would change again) | Medium | IT / Emco |
| 9 | **Export business** — Confirm Daily's doesn't export directly; determine if Foods-routed exports need any system support | Low | Sales / Tim |
| 10 | **Metadata comparison** — What data is captured for Daily's vs Foods across key entities? Where are the field/attribute gaps? | High | Jennifer (master data) + Rebecca |
| 11 | **AR automation** — Foods has heavy AR automation (unusual per M3 consultants). What does Daily's AR look like? How much automation exists? | Medium | Daily's accounting |
| 12 | **Fees & payments** — STF splits 50/50 and bypasses complexity. Would Daily's follow the same pattern? What other fee structures exist? | Medium | Finance |
| 13 | **Damco to-be documentation** — When will first modules be documented? What level of detail will be provided? | Medium | Damco / Rebecca |
| 14 | **AI code analysis feasibility** — Can AI (Claude/Copilot) meaningfully parse Synon/RPG source code to produce process-level descriptions? | Medium | Jennifer + Tim (proof of concept) |
| 15 | **Tim's knowledge transfer** — What institutional knowledge must be captured before July 1 retirement? Priority areas? | **Critical** | Tim / Frank |
| 16 | **JDE option decision** — Were any of the 4 Grant Thornton JDE options (July 2024) formally selected? Has Option 1 (partial JDE) been chosen, or is this still open? | High | Jennifer / McLean |
| 17 | **Transformation sequencing decision** — Was Option 2 (Tammy Ault's recommendation) formally approved? | High | Jennifer / Doug |
| 18 | **iSuites knowledge gap** — Angie (sole iSuites expert) retired July 2024. Who manages Fixed Assets now? Is there institutional knowledge risk? | Medium | Finance / IT |
| 19 | **CAT2 upgrade vs. replace** — If staying on CAT2, is an upgrade planned? Current version lacks QA, item reclassification. If moving to Carlisle, what's the timeline? | Medium | Daily's ops / IT |
| 20 | **Inventory costing mismatch** — JDE Assessment noted "complexities in integration due to functionality differences (lot vs. location level for inventory costing)" between M3 and CAT2. How does this affect target architecture? | Medium | Finance + IT |
| 21 | **Cost buildup on orders** — System Choices doc requires showing cost buildup on orders before invoice. Is this a new capability or existing? | Medium | Sales / Finance |
| 22 | **USDA / MPR integrations** — SOS must handle USDA/MPR integrations. What do these look like for Daily's specifically? | Medium | QA / Compliance |
| 23 | **Capability-System Mapping validation** — Mapping has been reviewed and incorporated into Section 2B. Confirm with Enterprise Architecture that it reflects the latest approved direction. | Low | Jennifer / Earl |

---

*This is a living document. Update as gaps are filled and decisions are made.*
