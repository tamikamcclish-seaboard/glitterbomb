# Documentation Standards

> **Audience:** AI agents and human developers  
> **Owner:** Jake Sweany  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines standards for project documentation including README files, documentation guidelines (style, organization, ownership), and PMO naming conventions for project artifacts.

### Agent Usage Note

When agents generate documentation (READMEs, design docs, etc.), they must follow the structure and style guidelines below. AI-generated documentation must be **specific, concise, and accurate** — no generic boilerplate. Agents must disclose AI involvement per Section 4 guidelines.

---

## 1. README Standards

Every project must have a README.md in the root of the repository. Include the following sections:

### Required Sections

| # | Section | Content |
|---|---------|---------|
| 1 | **Introduction** | Brief description — what it does, what problem it solves |
| 2 | **Structure** | Overview of project structure, entry points, anything non-standard |
| 3 | **Startup** | Steps to start the project locally, including environment variable locations, tips and tricks |
| 4 | **Dependencies** | Key dependencies, unique sources, location of product/API keys |
| 5 | **Deployment** | Steps needed to deploy the app |
| 6 | **Contribute** | How a developer can contribute to the project |

---

## 2. Documentation Guidelines

### Content

1. **Updating existing documentation is more important than creating new documents.** Ensure docs are current and usable.
2. **Consider your audience.** Who is this for? How will they use it? Write as if speaking to them directly.
3. **Simplify within reason.** Concise documentation is easier to maintain and reduces reader fatigue.
4. **Link to industry-standard guides** (e.g., [MDN](https://developer.mozilla.org/), [ECMA](https://www.ecma-international.org/)). Don't rewrite what's publicly available — reference it and note caveats.
5. If referencing an external standard, note the **version and date**.

### Style

1. Documents should be **short and to the point**. Avoid long explanations or irrelevant language.
2. AI usage for writing documentation should be **limited**. AI tools are prone to over-explaining and making errors.
3. If AI is used, **note exactly how** it was used (generated initial ideas? cleaned up existing text? etc.).
4. Use templates available on the wiki to format the document.

### Organization

1. Follow the structure outlined in template documents whenever possible.
2. **Link to other documents** in the wiki or this repo.
3. Note any documents that yours **depends on**.
4. Ensure your document is located in the **correct section**.

### Ownership

1. Each document **must be owned** by a team or individual responsible for keeping it updated.
2. Any code snippets in documentation **must be tested** before being committed.
3. Document owners must **fully vet** any AI-generated documentation and support its accuracy.

### Updates

1. **Understand the intent and context** of the document before making updates.
2. Add a line in the **revision log** noting the changes made.
3. **Notify the owning team or individual** about the update for review and approval.

---

## 3. PMO Naming Conventions

### Core Rules

- Always include the **Project Number** at the beginning of the document name.
- Avoid special characters other than **hyphens or periods**.
- Use **Title Case** for document names.
- Dates must use **YYYYMMDD** format.
- Approval artifacts must clearly identify the **approver** in the filename.

### Format Legend

| Placeholder | Description | Example |
|-------------|-------------|---------|
| `<Project Number>` | Official project identifier | `SDD 1234`, `WIM` |
| `<Approver Name>` | Approving authority | `Aaron Cordell` |
| `<YYYYMMDD>` | Date format | `20250525` |

### Standard Naming Patterns

| Phase / Folder | Document | Pattern | Example |
|---------------|----------|---------|---------|
| 01 Initiation | Project Charter | `<PN> Project Charter` | `SDD 1234 Project Charter` |
| 01 Initiation / Approvals | Charter Approval | `<Approver> Approval <PN> Project Charter` | `Aaron Cordell Approval SDD 1234 Project Charter` |
| 01 Initiation | Kickoff Deck | `<PN> Project Kick Off Deck` | `SDD 1234 Project KickOff Deck` |
| 02 Requirements | 3rd-Party Specs | `<PN> <DocName> <3rdParty>` | `SDD 1234 Specifications Grant Thornton` |
| 02 Requirements / Approvals | Requirements Docs | `<Approver> Approval <PN> Requirements Docs` | `Aaron Cordell Approval SDD 1234 Requirements Docs` |
| 03 Design / Approvals | Design Docs | `<Approver> Approval <PN> <DesignDocType>` | `Barb Gutierrez Approval SDD 1234 TDD` |
| 05 Test | Test Plan | `<PN> Test Plan` | `SDD 1234 Test Plan` |
| 05 Test / Approvals | UAT Results | `<Approver> Approval <PN> UAT Test Results` | `Aaron Cordell Approval SDD 1234 UAT Test Results` |
| 06 Deploy | Training Plan | `<PN> Training Plan` | `SDD 1234 Training Plan` |
| 06 Deploy / Approvals | Deploy Approval | `<Approver> Approval <PN> Deploy` | `Aaron Cordell Approval SDD 1234 Deploy` |
| 06 Deploy / Approvals | SOX Deploy | `<Approver> SOX Approval <PN> Deploy` | `Aaron Hunerdosse SOX Approval SDD 1234 Deploy` |
| 07 Close | Lessons Learned | `<PN> Lessons Learned` | `SDD 1234 Lessons Learned` |
| 07 Close | Closeout Checklist | `<PN> Project Closeout Checklist` | `SDD 1234 Project Closeout Checklist` |
| Confidential | Contracts | `<PN> Contract <Vendor>` | `SDD 1234 Contract Grant Thornton` |
| Confidential | SOWs | `<PN> SOW <Vendor>` | `SDD 1234 SOW Grant Thornton` |
| Project Mgmt | RAID Log | `<PN> RAID Log` | `SDD 1234 RAID Log` |
| Project Mgmt | Project Schedule | `<PN> Project Schedule` | `SDD 1234 Project Schedule` |
| Project Mgmt | Change Log | `<PN> Change Log` | `SDD 1234 Change Log` |
| Project Mgmt | Change Request | `<PN>.<001-N>` | `SDD1234.01` |
| Project Mgmt | Meeting Notes | `<PN> Meeting Notes <Subject> <YYYYMMDD>` | `SDD 1234 Meeting Notes Test Planning 20250525` |
| Project Mgmt | Weekly Status | `<PN> Weekly Status Report <YYYYMMDD>` | `SDD 1234 Weekly Status Report 20250525` |
| Miscellaneous | Research | `<PN> Research <Topic>` | `SDD 1234 Research – Funfacts about IBMi` |
| Miscellaneous | White Papers | `<PN> White Paper – <Topic>` | `SDD 1234 White Paper – Why did we do that?` |

### Additional Document Patterns (Draft)

| Phase | Document | Pattern | Owner |
|-------|----------|---------|-------|
| 01 Initiation | Work Intake / One-Pager | `WI <PN> <ProjectName> Project Request` | Rebecca Sullivan / David Blood |
| 01 Initiation | Estimating Template | `WI <PN> Estimate` | Rebecca Sullivan / David Blood |
| 02 Requirements | Requirements Document | `Requirements Document <PN>` | Rebecca Sullivan |
| 03 Design | Technical Design Doc | `TDD To-Be <Application> <PN>` | Amber O'Connor / Jake Sweany |
| 04 Build | Unit Test Results | `Unit Test Results <Application> <PN>` | Dev Lead |
| 05 Test | Testing Template | `Testing Document <PN> <ProjectName>` | Rebecca Sullivan |
| 06 Deploy | DMD / Cutover Plan | `DMD <PN> <ProjectName> <Application>` | Dev Lead / Frank Kelemen |
| 07 Close | TDD (As-Built) | `TDD As-Built <PN>` | Amber O'Connor / Jake Sweany |
| 07 Close | Infrastructure (As-Built) | `Infrastructure Design (As-Built) <PN>` | Frank Kelemen |
| 07 Close | Context Diagram (As-Built) | `Project Context Diagram (As-Built) <PN>` | Frank Kelemen |

---

## 4. AI Usage Disclosure in Documentation

When AI is used in creating or editing documentation:

1. **Note exactly how AI was used:**
   - Did it generate initial ideas?
   - Did it clean up text that was already written?
   - Was it used only for grammar/style checking?
2. Document owners are responsible for **vetting accuracy** of all AI-generated content.
3. AI-generated documentation must be **specific to the project** — no generic filler.

### Examples

| ❌ Bad AI Disclosure | ✅ Good AI Disclosure |
|---------------------|---------------------|
| "AI was used" | "AI was used to check grammar and writing style" |
| *(no mention)* | "AI generated initial draft; manually revised and validated" |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
