# Testing Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document defines testing standards across the SDLC — from unit testing through UAT, including test planning, execution, defect tracking, and traceability. For EDW-specific testing procedures, see [EDW.md](EDW.md) §EDW Testing.

### Agent Usage Note

Agents may generate unit test stubs and scaffolding but must not generate entire test suites. All generated tests must follow the conventions below. Agents must not bypass the UAT process or mark test cases as passed — only human testers with sign-off authority can do so.

---

## 1. Unit Testing Standards

### Principles

| Rule | Detail |
|------|--------|
| Single assertion focus | Do not test more than one thing per test |
| No logic in tests | Test code must not contain business logic |
| Single class per test file | Each test class tests one class |
| Mock external dependencies | Network, database, and API calls must be mocked |
| Test file naming | Same name as the file under test + `.test` suffix |

### Tools

| Stack | Testing Framework | Component Testing |
|-------|------------------|-------------------|
| React / TypeScript | Jest | React Testing Library |
| .NET / C# | xUnit | — |

### React Testing Example

```tsx
it('renders correctly', () => {
    const { getByText } = render(<Button title="Click me" />);
    expect(getByText('Click me')).toBeInTheDocument();
});
```

### Snapshot Testing

```tsx
it('matches snapshot', () => {
    const tree = renderer.create(<MyComponent />).toJSON();
    expect(tree).toMatchSnapshot();
});
```

### Mocking

```typescript
jest.mock('axios');
```

---

## 2. UAT Checklist

### Phase 1: Identify Key Stakeholders and Testers

- [ ] Stakeholders identified
- [ ] Testers identified

### Phase 2: Develop Test Cases

- [ ] Test case template is the most current version
- [ ] At least one test case traces back to each requirement
- [ ] Steps and expected results documented for each test case
- [ ] UAT testing document prepared

### Phase 3: Plan Test Approach

- [ ] Test environment(s) identified
- [ ] Pre-UAT task schedule created
- [ ] Master data configuration completed (e.g., new warehouse, EDI customer, items)
- [ ] Transactions confirmed ready for testing (e.g., fresh product created in advance)
- [ ] During-UAT task schedule created with responsible owners
- [ ] Testing times scheduled
- [ ] Contingency plan defined with technical and business contacts

### Phase 4: Communicate UAT Test Plan

- [ ] Meeting scheduled to discuss UAT test plan
- [ ] UAT test plan communicated and distributed to stakeholders and testers
- [ ] Training provided to testers
- [ ] Acceptance criteria included in test plan
- [ ] Azure DevOps user stories in **Ready for UAT** state

### Phase 5: Set Up Test Environment

- [ ] Test environment confirmed
- [ ] Data refreshed from production (if required)
- [ ] Data ready: inventory in place, pre-entry of orders/transactions completed
- [ ] Configuration items set up correctly
- [ ] Connections between test environments established
- [ ] Staging tables point to correct test environment
- [ ] Integrations point to test environments (PHIS, CBP, USDA, OpenText)
- [ ] Workaround planned if no test environment exists
- [ ] Permissions and roles set up for testers

### Phase 6: Execute UAT Test Plan

- [ ] UAT testing document ready to record results
- [ ] Defect log ready
- [ ] Defects include steps to reproduce and screenshots
- [ ] Azure DevOps bugs logged under correct user stories; developers tagged
- [ ] Follow defined step-by-step test process
- [ ] Resolve unexpected results or blocked test cases with team
- [ ] Document reasons for any incomplete test cases
- [ ] Coordinate retest of failed test cases
- [ ] Verify fixes before business retest
- [ ] Retest impacted areas to avoid regression
- [ ] Business retest completed
- [ ] UAT testing document and defect log updated after retest

### Phase 7: Post-Testing Activities

- [ ] Results reviewed with stakeholders
- [ ] Formal acceptance obtained (approval to move to production)
- [ ] Azure DevOps user stories marked **Complete**
- [ ] Test artifacts stored in project folder for audit purposes

### Phase 8: Submit CAB Request

- [ ] CAB request submitted
- [ ] CAB request and DMD submitted **at least two weeks** prior to deployment

---

## 3. Test Plan Template

### Structure

| Section | Content |
|---------|---------|
| **Test Environment** | URL of test environment |
| **Production Environment** | URL of production environment |
| **Test Goals / Objectives** | What this testing round aims to validate |
| **Resources** | Name, Business Area, Sign-Off Required?, Stakeholder Level, Team |
| **Test Schedule** | Task, Start, Finish |
| **Testers** | Name, Role, Email |

### Test Scenarios & Cases

| Column | Description |
|--------|-------------|
| Test Scenario ID | e.g., `S-001` |
| Test Scenario | Description of the scenario |
| Req. # | Requirement number |
| User Story (DevOps) | Link to Azure DevOps user story |
| Acceptance Criteria | From the requirement/user story |
| Test Case ID | e.g., `T-0001` |
| DevOps Test Case | Link to Azure DevOps test case |
| Description | What the test case validates |
| Procedure / Steps | Step-by-step execution instructions |
| Resources Needed | Data, access, or tools required |
| Expected Result | What should happen |
| Notes About Data | Specific data requirements |
| Approver | Who signs off on this test case |
| Date of Last Test | When last executed |
| Status | `P` / `F` / `B` / `NA` / `NR` |
| Comments | Additional notes |

---

## 4. Status Codes

### Test Case Status

| Code | Meaning |
|------|---------|
| `P` | Passed |
| `F` | Failed |
| `B` | Blocked |
| `NA` | Not Applicable |
| `NR` | Not Yet Run |

### Priority Codes

| Code | Meaning |
|------|---------|
| `H` | High |
| `M` | Medium |
| `L` | Low |

### Defect Workflow States

| State | Description |
|-------|-------------|
| New | Defect reported, not yet triaged |
| Open | Defect triaged and assigned |
| Ready for Retest | Fix deployed, awaiting verification |
| Retest Failed | Fix did not resolve the defect |
| Closed | Verified fixed |

---

## 5. Defect Log

### Columns

| Column | Description |
|--------|-------------|
| Defect # | e.g., `D-001` |
| Status | New / Open / Ready for Retest / Retest Failed / Closed |
| Date Created | When the defect was found |
| Reported By | Who found it |
| Related Test Case(s) | Which test case(s) exposed it |
| Description | What went wrong |
| Priority | H / M / L |
| Assigned To | Who is fixing it |
| Notes by Date | Newest on top |
| Date Closed | When verified fixed |

---

## 6. Traceability Matrix

Every requirement must have **at least one** test case covering it.

| Requirements ↓ / Test Cases → | T-0001 | T-0002 | T-0003 | ... | Coverage Count |
|-------------------------------|--------|--------|--------|-----|---------------|
| 1.01 | X | | | | 1 |
| 1.02 | | X | X | | 2 |
| 2.01 | | | | | 0 ← **Gap!** |

Rules:
- Every requirement row must have at least one `X`.
- Every test case column must appear in the matrix.
- Add columns before the coverage count as test cases are added.

---

## 7. Test Statistics

### Test Case Execution

| Status | # Test Cases | % |
|--------|-------------|---|
| Passed | | |
| Failed | | |
| Blocked | | |
| Not Run | | |
| N/A | | |
| **Total** | | |

### Defect Status

| Status | Count | % |
|--------|-------|---|
| New | | |
| Open | | |
| Ready for Retest | | |
| Retest Failed | | |
| Closed | | |
| **Total** | | |

---

## 8. Roles in Testing

| Role | Responsibility |
|------|---------------|
| Business Users | Validate requirements and real-world workflows |
| Business Analysts | Develop test cases and coordinate UAT |
| Database Administrators | Validate environment configuration and data flow |
| Project Manager / Team Lead | Coordinate planning and remove roadblocks |
| Developers / Engineers | Support technical troubleshooting during UAT |

---

## 9. Test Case Development Guidelines

Base test cases on:
- User stories
- Functional and non-functional requirements
- Edge cases and negative scenarios
- Error handling and standards compliance

For each test case:
- Document **steps**, **expected results**, and **actual results**.
- Identify **who performs each step**.
- A test case is not approved until the **approver sets Status = Passed**.
- Any failed test must have the defect resolved and then be **retested until Pass**.
- Anything not tested must include a **comment explaining why**, set Status = `NA`, and have an **approver who agrees**.

---

## 10. Contingency Planning

- Define corrective actions for failed steps.
- Identify escalation contacts and backup resources.
- Mirror production as closely as possible in test environments.
- Document manual steps required for environment setup.
- Ensure correct permissions and access to external systems.

---

## 11. Regression Testing

Regression testing is **required** for any change that modifies existing functionality, shared components, or integration points. It is a distinct test type — not simply a retest of bug fixes.

### 11.1 When Regression Testing Is Required

| Trigger | Regression Scope |
|---------|-----------------|
| Feature change that modifies existing behavior | All related workflows and downstream consumers |
| Bug fix | Original test case + impacted areas identified during root cause analysis |
| Configuration change | Workflows affected by the configuration parameter |
| Database schema change | All applications and reports that consume the affected tables/views |
| Dependency upgrade (libraries, frameworks) | Core application flows + any features relying on the upgraded dependency |

### 11.2 Regression Test Approach

1. Identify the **impact area** — which user flows, integrations, and data paths could be affected by the change.
2. Select regression test cases from the existing test case library. If no library exists, create cases for the impacted workflows.
3. Execute regression tests in the **TST or STG** environment after the targeted change has been deployed there.
4. Document results using the same defect log and status codes (§4, §5) as UAT.
5. Any regression failures must be resolved and retested before the change is promoted to the next environment.

### 11.3 Test Approval Gate

**Test results (unit tests, UAT, and regression) must be reviewed and approved by an authorized stakeholder before the change is promoted to the next environment.** This is a mandatory gate — see [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §4 Promotion Rules.

---

## 12. Polaris-Native Testing

Applications and pipelines built natively on the Polaris platform are still subject to the testing standards in this document. The following considerations apply:

| Concern | Guidance |
|---------|----------|
| **UAT** | The 8-phase UAT checklist (§3) applies. Polaris applications must be tested by business users in the staging enrollment before production promotion. |
| **Data pipeline testing** | Follow the same row-count comparison, spot-check, and incremental processing verification procedures as EDW testing (see [EDW.md](EDW.md) §9). |
| **Ontology validation** | Verify that ontology objects correctly map to source data — confirm object counts, property values, and link relationships. |
| **Traceability** | Polaris features must appear in the traceability matrix (§6) with corresponding test cases. |
| **Defect logging** | Use the same defect log structure (§5) for issues found during Polaris testing. |
| **Formal acceptance** | Business stakeholders must formally accept Polaris-native solutions before production promotion, following the same sign-off process as traditional applications. |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-17 | Ryan Mitchell | Added §11 Polaris-Native Testing |
| 2026-02-18 | Ryan Mitchell | Added §11 Regression Testing with test approval gate; renumbered Polaris-Native Testing to §12 — KPMG ITGC remediation |
