# Business Process Flow Generator

> **Status:** Approved
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-07
> **Approved by:** User on 2026-04-07

---

## Overview

The Business Process Flow Generator is an intelligent system that transforms unstructured business documents (project charters, requirements docs, process descriptions, meeting notes) and conversational input into clear, executable flow diagrams. Users can upload documents, paste text, or describe workflows in natural language via chat. The system analyzes content to extract process actors, triggers, sequential steps, and decision points, then generates a visual diagram ready for immediate use in Microsoft Visio. This streamlines how business teams visualize, communicate, and iterate on enterprise workflows.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Enterprise Architecture |
| **Level 2 Capability** | Business Architecture |
| **Sub-Capability** | Business Process Mapping |
| **Rationale** | The system enables business process mapping — a core sub-capability of Business Architecture. Users are Business Analysts and Project Managers documenting enterprise workflows. The output (process flow diagrams) is a foundational artifact for process modeling and architecture governance. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **Business Analyst** | Cross-functional process owner, documents complex workflows | Extract process flows from dense documents quickly; create shareable, accurate diagrams without manual drawing software skills |
| **Project Manager** | Coordinates multi-team initiatives, tracks dependencies | Visualize project workflows and decision trees from meeting notes; communicate constraints and handoffs to stakeholders |
| **Operations Manager** | Owns documented procedures and process improvement | Convert existing process documentation into standardized diagrams for training and compliance documentation |

---

## User Journeys

### Journey 1 — Business Analyst Uploads Project Charter

**Persona:** Business Analyst  
**Trigger:** New project charter document arrives (DOCX or PDF)

1. BA navigates to the app and clicks "Upload Document"
2. BA selects a project charter file describing a new product launch approval process
3. System ingests the document and analyzes text for process entities (approval authority, review stages, escalation conditions)
4. System generates a flow diagram showing: Submission → Department Review → Director Approval → (Decision: Approved/Rejected) → Notification
5. BA reviews the generated diagram on-screen
6. BA clicks "Export to Visio" — a Visio-ready file (.vdx or embedded object) is created
7. BA opens the diagram in Visio, adds annotations, refines swimlanes, and publishes to the project repository
8. **Outcome:** Process flow is now documented, shareable, and editable by the stakeholder team

**Success:** Diagram accurately reflects all actors, decision points, and sequence; BA can open and edit in Visio without errors

---

### Journey 2 — Project Manager Pastes Meeting Notes

**Persona:** Project Manager  
**Trigger:** PM completes a requirements-gathering meeting

1. PM opens the app and selects "Paste Text"
2. PM copies-and-pastes 2 pages of meeting notes covering a new vendor onboarding workflow
3. System recognizes keywords: VENDOR sends REQUEST → PROCUREMENT team checks BUDGET → if GREEN-LIT, initiates CONTRACT → if NOT, sends REJECTION
4. System generates a flow diagram with these three primary actors (VENDOR, PROCUREMENT, CONTRACT TEAM) and the conditional branches
5. PM sees the diagram and realizes a missing step (Legal Review) — manually suggests an insert point
6. System regenerates with the new step inserted
7. PM clicks "Export to Visio" and sends the .vdx file to Legal and Procurement for review
8. **Outcome:** Multi-team workflow is now visualized and ready for stakeholder sign-off

**Success:** All meeting action items and stakeholders appear in the diagram; editable in Visio; PM can add annotations in Visio without data loss

---

### Journey 2b — Project Manager Describes Process via Chat

**Persona:** Project Manager  
**Trigger:** PM wants to quickly sketch out a workflow during a planning session

1. PM opens the app and selects "Chat" tab
2. PM types: "I need a process for onboarding new contractors. They submit an application, HR reviews it, then we check background, and if approved, IT provisions access. If rejected, we notify the applicant."
3. System parses the chat input and extracts entities: CONTRACTOR (submits), HR (reviews), BACKGROUND CHECK process, IT (provisions), APPLICANT (notification)
4. System generates a flow diagram with these steps and the approval/rejection decision branch
5. PM can see the diagram instantly and click "Refine" to add more details via follow-up chat or export immediately
6. PM clicks "Export to Visio" and shares the .vdx with the HR and IT teams
7. **Outcome:** A complete workflow is generated from natural conversation in under 1 minute, requiring no document preparation

**Success:** Chat description is accurately parsed into a valid process flow; diagram is complete and editable in Visio without additional user input

---

### Journey 3 — Analyst Uploads Requirements Document

**Persona:** Operations Manager  
**Trigger:** Requirements document for a new compliance process is available (XLSX or DOCX)

1. Analyst opens the app and uploads a requirements document describing a new employee onboarding compliance workflow
2. Document includes sections: Pre-Hire Checks → Background Verification → System Access Provisioning → Manager Notification → First-Day Orientation
3. System extracts the sequential steps and identifies decision points (Background cleared? Access approved?)
4. System generates a flow diagram with swimlanes for HR, IT, Manager, and Employee
5. Analyst reviews, notices the swimlanes are correct, but wants to adjust step groupings
6. System allows inline editing (drag-drop steps, rename actors)
7. Analyst clicks "Export to Visio" and saves the file to the compliance wiki for training documentation
8. **Outcome:** Compliance process is now formally documented, visual, and shareable with all stakeholders

**Success:** All process steps appear in correct order; swimlanes are properly assigned; diagram opens in Visio without artifacts

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | System accepts document uploads (DOCX, XLSX, TXT, PDF) via file input or drag-drop | Must |
| F2 | System accepts plain text paste (up to 5,000 characters per paste) | Must |
| F2a | System accepts natural language chat input — user describes process in conversational format, system parses and generates diagram | Must |
| F3 | System analyzes input text to extract process actors/roles (e.g., PROCUREMENT, VENDOR, MANAGER) | Must |
| F4 | System identifies triggers (events that initiate process), steps (sequential actions), and decision points (conditional branches) | Must |
| F5 | System generates a flow diagram (visual representation with boxes, arrows, and decision diamonds) in a standard format | Must |
| F6 | System exports diagram to Visio-compatible format (.vdx or embeddable object) ready for download | Must |
| F7 | System displays generated diagram for preview and allows basic inline edits (rename actors, reorder steps) | Must |
| F8 | System supports regeneration (user refines input or adds context, system re-analyzes and updates diagram) | Should |
| F9 | System sanitizes and validates exported Visio output to ensure it opens without corruption | Must |
| F10 | System tracks user uploads and generated diagrams (audit trail for compliance) | Should |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Document processing completes within 30 seconds for typical input (< 10 KB document) |
| NF2 | Performance | Diagram preview renders in browser within 3 seconds |
| NF3 | Usability | UI requires no training — users with basic software experience can upload → generate → export in < 2 minutes |
| NF4 | Usability | Error messages are clear and actionable (e.g., "Could not extract actors from document. Try adding role names explicitly.") |
| NF5 | Accessibility | WCAG 2.1 AA compliance for all UI elements (contrast, keyboard navigation, screen reader support) |
| NF6 | Authentication | All users must authenticate via Entra ID (enterprise identity); no guest access |
| NF7 | Scalability | System supports 5+ concurrent users processing diagrams without performance degradation |
| NF8 | Deployment | Local-first, self-hosted option available (on-premises or private Azure tenant); no dependency on SaaS providers except where explicitly documented |
| NF9 | Data Retention | Uploaded documents and generated diagrams retained for 90 days; users can request earlier deletion |
| NF10 | Data Security | All documents encrypted in transit (TLS 1.2+) and at rest (AES-256); no documents stored in unencrypted temporary files |

---

## Seed Data

| # | Entity / Document | Volume | Description |
|---|------------------|--------|-------------|
| SD1 | Project Charter (DOCX) | 1 | Real-world example: Product launch approval process with 4 roles, 7 steps, 2 decision points |
| SD2 | Process Description (TXT) | 1 | Vendor onboarding workflow: 5 sequential steps, 3 actors, 1 conditional branch |
| SD3 | Meeting Notes (DOCX) | 1 | Employee onboarding compliance: 6 steps, 4 swimlanes, 3 decision points |
| SD4 | Requirements Document (XLSX) | 1 | Customer complaint handling: sequential process with escalation rules and SLA checkpoints |

**Seed Data Principles:**
- Each seed document is realistic and mirrors typical enterprise workflows that users will analyze
- Documents vary in format (TXT, DOCX, XLSX) to test system robustness across file types
- Workflows include multiple actors, sequential steps, and decision points to exercise full diagram generation
- Sample data is fictional but consistent with real business language (no actual company data)

---

## Out of Scope

- **Real-time collaboration:** Multiple users editing the same diagram simultaneously in the app (future capability)
- **Visio Add-in:** Direct Visio integration via COM or Office Add-ins; MVP generates downloadable .vdx files only
- **Version control:** Tracking diagram versions or comparing changes over time (future capability)
- **Advanced AI context:** Domain-specific inference (e.g., "this is a sales process, use sales terminology"); MVP uses generic business process vocabulary
- **Automatic workflow execution:** System does not execute the generated workflows or monitor real-time process instances (reporting only)
- **Third-party integrations:** SharePoint, Teams, Slack notifications in MVP. Document upload is local or web interface only
- **Custom shape libraries:** Users cannot define custom shapes or diagram styles in MVP (standard Visio shapes only)

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | MVP allows upload/paste of business documents | User can successfully upload DOCX, XLSX, TXT file and see it processed without errors |
| S2 | Flow diagram generation works for all 3 user journeys | BA, PM, and Analyst can each upload a document and receive a valid diagram within 30 seconds |
| S3 | Generated diagram is editable in Visio | Exported .vdx file opens in Microsoft Visio without corruption; user can modify shapes, text, and connections |
| S4 | Diagram accurately reflects process structure | Generated diagram includes all actors (roles), steps, triggers, and decision points from input document; user validation through walkthrough |
| S5 | System is accessible and requires no training | New user can complete upload → generate → export workflow in < 5 minutes without documentation |
| S6 | All Visio exports are valid and tested | Exported .vdx files pass Visio validation; no files are corrupted or unreadable |
| S7 | Deployed and accessible | MVP deployed to dev environment (Azure App Service or equivalent); authenticated users can access via browser URL |
| S8 | Security baseline met | All documents encrypted at rest and in transit; authentication enforced; audit log captures all uploads and exports |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | Which AI/ML service will perform text analysis and entity extraction? (Azure OpenAI, Hugging Face, custom NLP model) | User | Pending — recommend Azure OpenAI for enterprise support and compliance |
| Q2 | Should the MVP include automatic swimlane assignment to actors, or is manual swimlane definition acceptable? | User | Pending — recommend automatic for MVP; manual refinement in Visio |
| Q3 | How many decision points/conditional branches should the system support per diagram? (Any limit or no limit?) | User | Pending — recommend no hard limit; test with 10+ branches for performance |
| Q4 | What is the maximum file size for uploads? (e.g., 10 MB, 100 MB, unlimited) | User | Pending — recommend 10 MB for MVP; can increase if needed |
| Q5 | Should the system support multi-language input documents, or English-only for MVP? | User | Pending — English-only for MVP; expand post-launch if demand exists |
| Q6 | Are there specific Visio diagram templates or styles the organization requires? | User | Pending — recommend standard Visio flowchart shapes for MVP; can customize post-launch |
| Q8 | For chat-based input, should the system support multi-turn chat (iterative conversation) or single prompt only? | User | Pending — single prompt for MVP; multi-turn conversation in Phase 2 |
| Q7 | What is the approval workflow for diagram quality/accuracy before sharing with stakeholders? | User | Pending — recommend user-driven; BA/PM reviews in Visio before distribution (system does not enforce approval gate in MVP) |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-07 | 🔍 Business Analyst | Initial draft: Requirements, user journeys, and success criteria based on user interview |
