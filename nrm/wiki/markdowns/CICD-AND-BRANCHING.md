# CI/CD & Branching Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document defines the branching strategy, CI/CD pipeline patterns, merge policies, and environment promotion rules used at Seaboard Foods. All projects using Azure DevOps must follow these conventions.

### Agent Usage Note

Agents must reference this document when generating pipeline YAML, proposing branching strategies, or scaffolding DevOps configurations. Agents must not modify pipeline definitions or merge policies without human approval. When generating project scaffolding, include the appropriate pipeline YAML template.

---

## 1. Branching Strategy

### Branch Types

| Branch | Purpose | Created From | Merges Into | Naming |
|--------|---------|-------------|------------|--------|
| `main` | Production-ready code | — | — | `main` |
| `develop` | Integration branch for in-progress work | `main` | `main` (via release) | `develop` |
| `feature/*` | New feature development | `develop` | `develop` | `feature/<work-item-id>-<short-description>` |
| `bugfix/*` | Non-critical bug fixes | `develop` | `develop` | `bugfix/<work-item-id>-<short-description>` |
| `hotfix/*` | Critical production fixes | `main` | `main` AND `develop` | `hotfix/<work-item-id>-<short-description>` |
| `release/*` | Release stabilization | `develop` | `main` AND `develop` | `release/<version>` |

### Branch Naming Rules

- Always include the **Azure DevOps work item ID** in the branch name.
- Use **lowercase** with **dashes** to separate words.
- Keep descriptions short (3–5 words max).

**Examples:**
```
feature/12345-feed-order-validation
bugfix/12350-fix-null-warehouse-code
hotfix/12400-patch-jwt-expiry
release/2.1.0
```

### Branch Lifecycle

1. Create a feature branch from `develop`.
2. Commit using [Conventional Commits](CODING-STANDARDS.md) format.
3. Push and create a PR into `develop`.
4. After PR approval and merge, delete the feature branch.
5. When ready for release, create a `release/*` branch from `develop`.
6. After final testing, merge `release/*` into `main` **and** back into `develop`.
7. Tag `main` with the version number.

---

## 2. Merge Policies

All repositories must enforce these policies on `main` and `develop` branches:

### Required PR Policies

| Policy | Setting |
|--------|---------|
| **Minimum reviewers** | At least 1 reviewer required; 2 recommended for `main` |
| **Build validation** | PR build must pass before merge is allowed |
| **Linked work items** | At least one linked Azure DevOps work item required |
| **Comment resolution** | All PR comments must be resolved before merge |
| **Merge type** | Squash merge for feature/bugfix → develop; merge commit for release → main |

### Code Review Requirements

- Reviewers must check against the relevant standards documents (see [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) §Phase 5).
- Security-sensitive changes require a second reviewer from the security team.
- AI-generated code must be explicitly noted in the PR description.

---

## 3. Pipeline Patterns (Azure DevOps)

### Pipeline Types

| Pipeline | Trigger | Purpose |
|----------|---------|---------|
| **PR Build** | Pull request created/updated | Lint, build, unit test — fast feedback |
| **CI Build** | Merge to `develop` | Full build, test, security scan, publish artifacts |
| **Release** | Merge to `main` or manual trigger | Deploy to staging → production with approvals |

### PR Build Pipeline

Every repository must have a PR validation pipeline that runs:

```yaml
# Example: PR validation pipeline
trigger: none

pr:
  branches:
    include:
      - develop
      - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '20.x'

  - script: npm ci
    displayName: 'Install dependencies'

  - script: npm run lint
    displayName: 'Lint'

  - script: npm run build
    displayName: 'Build'

  - script: npm test -- --coverage
    displayName: 'Unit tests'
```

### CI Build Pipeline

Triggered on merge to `develop`, the CI pipeline adds security scanning and artifact publishing:

```yaml
trigger:
  branches:
    include:
      - develop

steps:
  # ... build and test steps from PR pipeline ...

  - script: npm audit --audit-level=high
    displayName: 'Dependency security scan'

  - task: PublishBuildArtifacts@1
    inputs:
      pathToPublish: '$(Build.ArtifactStagingDirectory)'
      artifactName: 'drop'
```

### Release Pipeline

Releases follow environment promotion with manual approval gates:

```yaml
stages:
  - stage: DeployDev
    displayName: 'Deploy to DEV'
    jobs:
      - deployment: DeployDev
        environment: 'dev'

  - stage: DeployTest
    displayName: 'Deploy to TST'
    dependsOn: DeployDev
    jobs:
      - deployment: DeployTest
        environment: 'test'
        # Manual approval gate configured on the environment

  - stage: DeployProd
    displayName: 'Deploy to PRD'
    dependsOn: DeployTest
    jobs:
      - deployment: DeployProd
        environment: 'production'
        # Manual approval gate + CAB approval required
```

### .NET Pipeline Variant

```yaml
steps:
  - task: DotNetCoreCLI@2
    inputs:
      command: 'restore'
    displayName: 'Restore NuGet packages'

  - task: DotNetCoreCLI@2
    inputs:
      command: 'build'
      arguments: '--configuration Release --no-restore'
    displayName: 'Build'

  - task: DotNetCoreCLI@2
    inputs:
      command: 'test'
      arguments: '--no-build --configuration Release'
    displayName: 'Run tests'
```

---

## 4. Environment Promotion

### Environments

| Environment | Abbreviation | Purpose | Deployment |
|-------------|-------------|---------|------------|
| **Development** | DEV | Active development and integration testing | Automatic on merge to `develop` |
| **Test** | TST | QA and UAT | Manual trigger with approval |
| **Staging** | STG | Pre-production validation (mirrors PRD) | Manual trigger with approval |
| **Production** | PRD | Live environment | Manual trigger + CAB approval |

### Promotion Rules

1. Code flows **one direction**: DEV → TST → STG → PRD.
2. **Never** deploy directly to PRD without passing through TST.
3. STG is optional but **recommended** for high-risk or SOX-relevant deployments.
4. Each promotion requires the previous environment's tests to pass.
5. **Test results must be reviewed and approved by an authorized stakeholder before the change is promoted to the next environment.** UAT sign-off (see [TESTING.md](TESTING.md) §Phase 7) must be documented before promotion to STG or PRD.
6. PRD deployments require **CAB approval** submitted at least two weeks in advance (see [TESTING.md](TESTING.md) §Phase 8).
7. SOX-relevant PRD deployments additionally require **SOX data owner approval** (see [SECURITY.md](SECURITY.md) §SOX).
8. EDW DDL must be regenerated when promoting between environments (see [EDW.md](EDW.md)).

### Polaris-Native Deployments

Solutions built natively on the Polaris platform follow the platform's own promotion workflow rather than Azure DevOps pipelines. However, the same governance principles apply:

1. **Same directional flow** — Development enrollment → Staging enrollment → Production enrollment.
2. **Same approval gates** — CAB and SOX approvals are still required for production promotions.
3. **Hybrid solutions** — if a project includes both Polaris-native components and custom code (APIs, UIs), the custom code follows the Azure DevOps pipeline process while the Polaris components follow the platform promotion workflow. Both must be coordinated in the DMD / Cutover Plan.
4. **Version tracking** — document the Polaris branch/tag being promoted alongside any traditional code versions in the deployment artifact.

See [ENVIRONMENTS.md](ENVIRONMENTS.md) §Polaris Environments for enrollment-based environment details.

### Rollback

- Every production deployment must have a documented **rollback plan** in the DMD / Cutover Plan.
- Database rollback scripts must be prepared and tested before deployment.
- If a deployment fails post-verification, execute the rollback within the maintenance window.

---

## 5. Automated Quality Gates

These checks run automatically in pipelines and **must pass** before code can proceed:

### PR Build Gates

| Gate | Tool | Blocks Merge? |
|------|------|--------------|
| Lint | ESLint / StyleCop | Yes |
| Build | npm / dotnet | Yes |
| Unit tests | Jest / xUnit | Yes |
| Test coverage | Jest --coverage | Warn (≥ 70 %) |

### CI Build Gates

| Gate | Tool | Blocks Promotion? |
|------|------|------------------|
| All PR gates | (inherited) | Yes |
| Dependency scan | `npm audit` / Snyk / OWASP Dependency Check | Yes (high/critical) |
| SAST | SonarQube / similar | Yes (critical findings) |
| Swagger validation | swagger-cli validate | Yes (API projects) |

### Pre-Production Gates

| Gate | Method | Required By |
|------|--------|------------|
| UAT sign-off | Manual (see [TESTING.md](TESTING.md)) | Business stakeholders |
| Security attestation | Manual (see [SECURITY.md](SECURITY.md) §4.3) | Information Security |
| CAB approval | Manual submission | Change Advisory Board |
| SOX approval | Manual (if applicable) | SOX data owners |

---

## 6. Pipeline Standards

### General Rules

- Pipeline YAML files live in the repository root or a `/pipelines` folder.
- Use **template files** for shared pipeline steps across projects.
- Pipeline variables for secrets must use **Azure DevOps variable groups** linked to a vault — never inline secrets.
- Build numbers should include the date and build counter: `$(Date:yyyyMMdd).$(Rev:r)`.
- Pipeline changes follow the same PR review process as application code.

### Naming Conventions

| Resource | Pattern | Example |
|----------|---------|---------|
| Pipeline name | `<project>-<type>` | `feed-order-api-ci`, `geofencer-pr` |
| Environment | `<env>` | `dev`, `test`, `staging`, `production` |
| Variable group | `<project>-<env>-vars` | `feed-order-api-prod-vars` |
| Service connection | `<project>-<env>-deploy` | `geofencer-prod-deploy` |

---

## 7. Segregation of Duties (SoD)

Segregation of duties ensures that no single individual can both develop **and** deploy a change to a production environment without independent oversight. These controls are required for ITGC compliance.

### 7.1 Core SoD Principles

| Principle | Requirement |
|-----------|-------------|
| **Development ≠ Deployment** | Users with the ability to write or commit code (Contributors) shall not have access to approve or execute deployments to the **production** environment. |
| **Author ≠ Approver** | The PR reviewer/approver must not be the same individual who authored the change. Azure DevOps branch policies enforce this by preventing self-approval. |
| **Change ≠ Promotion** | The individual who initiates a release pipeline run to PRD must not be the individual who developed or reviewed the underlying change, unless the environment approval gate is assigned to a separate approver. |
| **No self-service PRD** | Direct pushes to `main` are prohibited. All changes reach `main` through a reviewed and approved PR or release merge. |

### 7.2 Azure DevOps Permission Groups

The following role structure enforces SoD:

| Role Group | Permissions | Who |
|------------|-------------|-----|
| **Contributors** | Create branches, commit code, create PRs, trigger PR builds | All developers |
| **Reviewers** | Approve PRs, vote on code reviews | Senior developers, tech leads, engineering leadership |
| **Environment Approvers** | Approve deployment gates for TST, STG, PRD | Engineering leadership, designated release managers |
| **Project Administrators** | Manage branch policies, pipeline definitions, permissions | Engineering leadership only |

> **Control:** A **Contributor** may not also be an **Environment Approver** for the same project's PRD environment. This separation must be validated during periodic access reviews (see [SECURITY.md](SECURITY.md) §8.5).

### 7.3 Agent SoD Constraints

AI agents are subject to additional SoD restrictions (see [AI-AND-AGENTS.md](AI-AND-AGENTS.md) §6.2):

- Agents **must not** open, approve, or merge pull requests.
- Agents **must not** trigger deployments or approve environment gates.
- Agents **must not** modify branch policies or pipeline permissions.

### 7.4 SoD Verification

SoD compliance is verified through:

1. **Automated enforcement** — Azure DevOps branch policies prevent self-approval of PRs and require build validation.
2. **Environment gate configuration** — PRD approval gates are assigned to a restricted approver group that does not include Contributors.
3. **Periodic access review** — at least semi-annually, engineering leadership reviews Azure DevOps permissions to confirm that SoD assignments remain valid (see [SECURITY.md](SECURITY.md) §8.5).
4. **Periodic change review** — at least monthly, an independent reviewer validates that all production changes were properly approved (see §9).

---

## 8. Emergency Changes

Emergency changes are production fixes that cannot follow the standard CAB approval timeline due to critical business impact. All emergency changes must still be authorized, documented, and reviewed after implementation.

### 8.1 Emergency Change Classification

A change qualifies as **emergency** only when **all** of the following criteria are met:

| Criterion | Description |
|-----------|-------------|
| **Production impact** | A system outage, data corruption, security vulnerability, or critical business process failure is occurring or imminent. |
| **Time constraint** | The standard change process (2-week CAB lead time) cannot be followed without causing continued harm to the business. |
| **No workaround** | No temporary workaround or manual process can mitigate the impact while a standard change is processed. |

Changes that are merely urgent but have a viable workaround do **not** qualify as emergency.

### 8.2 Emergency Change Process

| Step | Action | Responsible |
|------|--------|-------------|
| 1 | **Verbal approval** — Contact the Engineering Manager or designated alternate for verbal authorization to proceed. | Developer initiating the fix |
| 2 | **Create hotfix branch** — Branch from `main` using `hotfix/<work-item-id>-<short-description>`. Create a work item if one does not exist. | Developer |
| 3 | **Implement and test** — Develop the fix, run automated quality gates (lint, build, unit tests). Perform targeted testing appropriate to the scope of the change. | Developer |
| 4 | **PR review** — Create a PR into `main`. A minimum of one reviewer must approve, even in an emergency. If no reviewer is available in-person, a virtual approval (Teams, email) is acceptable with documentation. | Developer + Reviewer |
| 5 | **Deploy to PRD** — An Environment Approver (not the developer) approves the PRD environment gate and the deployment proceeds. | Environment Approver |
| 6 | **Merge back to develop** — Merge the hotfix into `develop` to keep branches synchronized. | Developer |

### 8.3 Post-Implementation Requirements

All emergency changes must complete the following within **5 business days** of deployment:

| Requirement | Detail |
|-------------|--------|
| **Retroactive CAB notification** | Submit a retrospective CAB entry documenting the change, rationale, and timeline. |
| **Post-implementation review** | Engineering leadership reviews the change to confirm it was appropriate, properly tested, and did not introduce new risks. |
| **Post-implementation testing** | Conduct regression testing on impacted areas and document results. |
| **Formal approval** | The Engineering Manager (or designated alternate) provides written approval in the work item confirming the emergency classification was justified. |
| **Documentation** | Update the work item with: rationale for emergency classification, impact assessment, testing performed, and approver sign-off. |

### 8.4 Emergency Change Log

All emergency changes are tracked in a log reviewed during periodic change reviews (§9). The log includes:

| Field | Description |
|-------|-------------|
| Work Item ID | Azure DevOps work item |
| Date/Time | When the emergency change was deployed |
| Description | What was changed and why |
| Verbal Approver | Who authorized the emergency |
| PR Reviewer | Who reviewed the code |
| Deployer | Who approved the environment gate |
| Post-Review Date | When the post-implementation review was completed |
| Post-Review Outcome | Accepted / Finding |

---

## 9. Periodic Change Review

An independent review of all production changes ensures that preventive controls (PRs, approvals, testing) are functioning as intended.

### 9.1 Frequency & Scope

| Attribute | Value |
|-----------|-------|
| **Frequency** | Monthly |
| **Scope** | All changes deployed to PRD during the review period |
| **Reviewer** | An independent reviewer who was not involved in developing or deploying the changes (engineering leadership, internal audit, or designated reviewer) |

### 9.2 Review Procedure

For each production change during the period, the reviewer verifies:

1. A corresponding **Azure DevOps work item** exists and is linked to the PR.
2. The PR received **at least one approval** from a reviewer who is not the author.
3. The **PR build** (automated quality gates) passed before merge.
4. **Test evidence** exists (unit test results, UAT sign-off, or documented testing for the change scope).
5. The **environment promotion** followed the correct path (DEV → TST → PRD).
6. **CAB approval** was obtained prior to deployment (or a valid emergency change entry exists).
7. For SOX-relevant changes, **SOX data owner approval** is documented.

### 9.3 Exception Handling

If the review identifies a change that was deployed without proper authorization:

1. Document the finding with the change details, expected control, and actual control state.
2. Investigate the root cause (process failure, access misconfiguration, emergency not documented, etc.).
3. Remediate — close any access gaps, update procedures, or address training needs.
4. Report findings to engineering leadership and include in the next periodic access review.

### 9.4 Evidence Retention

Monthly change review results are retained for a minimum of **2 years** and made available for internal and external audit upon request.

---

## 10. Configuration Change Management

### 10.1 Definition

A **configuration change** is any modification to the settings, parameters, or behavior of a system that is not a program code change. Configuration changes are subject to the same approval, testing, and SoD requirements as program changes.

| Change Type | Examples | Approval Path |
|-------------|----------|---------------|
| **Application configuration** | Environment variables, feature flags, connection strings, config files checked into source control | Standard PR review and environment promotion process (§2, §4) |
| **Pipeline configuration** | Pipeline YAML, variable groups, service connections, environment definitions | Standard PR review process (§6) |
| **System/infrastructure configuration** | Database server settings, firewall rules, OneLogin policies, Polaris enrollment settings, IIS/web server settings | Ivanti change ticket with approval from the responsible system owner |
| **Security configuration** | Password policies, role assignments, permission group changes, vault access policies | Ivanti change ticket with approval from Information Security |

### 10.2 Approval Rules

1. **Application and pipeline configuration** changes in source control follow the same PR review and environment promotion process as program changes.
2. **System/infrastructure and security configuration** changes that are outside source control require an **Ivanti change ticket** with approval from the responsible system owner or Information Security before implementation.
3. All configuration changes — regardless of type — must be **tested** in a non-production environment before deployment to PRD whenever feasible. If testing is not feasible (e.g., the setting only applies to PRD), the change ticket must document the rationale and include a rollback plan.
4. **Emergency configuration changes** follow the same emergency change process (§8).

### 10.3 Agent Constraints

Agents must not modify system or security configurations. Agents may propose application configuration changes (e.g., environment variables, feature flags) through code but these are subject to the standard PR review process.

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Where does feature work branch from? | `develop` |
| Where do hotfixes branch from? | `main` |
| What merge type for features? | Squash merge |
| What merge type for releases? | Merge commit |
| How many reviewers for PRs? | At least 1 (2 for `main`) |
| Can I deploy straight to PRD? | No — must pass through TST first |
| When do I submit the CAB request? | At least 2 weeks before deployment |
| Where do pipeline secrets go? | Azure DevOps variable groups linked to a vault |
| Can a developer deploy their own code to PRD? | No — SoD requires separate approver (§7) |
| What qualifies as an emergency change? | Production outage/security issue with no workaround (§8) |
| What is a configuration change? | Any non-code system modification — see §10 for types |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — new document for agentic pipeline |
| 2026-02-17 | Ryan Mitchell | Added Polaris-Native Deployments section under Environment Promotion |
| 2026-02-18 | Ryan Mitchell | Added §7 Segregation of Duties, §8 Emergency Changes, §9 Periodic Change Review, §10 Configuration Change Management — KPMG ITGC remediation |
