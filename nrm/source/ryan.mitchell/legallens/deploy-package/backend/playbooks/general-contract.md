# General Contract Review Playbook

> **Owner**: Seaboard Foods Legal Department
> **Last Updated**: 2026-03-03
> **Applies To**: All commercial contracts (MSA, SaaS, SOW, vendor, service agreements)

---

## MANDATORY CHECKLIST

You MUST evaluate every item below and include a finding for each, even if the clause is acceptable or missing. If an item is not present in the contract, flag it as an issue ("Missing clause: [item]").

### 1. Liability & Indemnification

- [ ] **Liability Cap**: Is there a limitation of liability? What is the cap amount? Is it mutual?
  - *Seaboard Standard*: Minimum $500,000 or 12 months of fees, whichever is greater. Must be mutual.
  - *Red Flags*: No cap, cap less than $500K, one-sided cap favoring vendor, exclusion of direct damages.

- [ ] **Indemnification**: Is indemnification mutual? What triggers are covered?
  - *Seaboard Standard*: Must be mutual for breaches, IP infringement, and negligence.
  - *Red Flags*: One-sided indemnification, missing IP indemnity, uncapped indemnification obligations for Seaboard.

- [ ] **Insurance Requirements**: Are insurance minimums specified? Types and amounts?
  - *Seaboard Standard*: CGL $1M per occurrence / $2M aggregate, Professional Liability $1M, Workers' Comp statutory, Auto $1M.
  - *Red Flags*: No insurance requirements, amounts below standards, missing certificate requirement.

### 2. Intellectual Property

- [ ] **IP Ownership**: Who owns custom deliverables? Who owns pre-existing IP?
  - *Seaboard Standard*: Seaboard owns all custom work product/deliverables. Vendor retains pre-existing IP with perpetual, royalty-free license to Seaboard.
  - *Red Flags*: Vendor owns custom deliverables, no license-back for pre-existing IP, work-for-hire language that's ambiguous.

- [ ] **IP Infringement Indemnity**: Does the vendor indemnify for IP infringement claims?
  - *Seaboard Standard*: Vendor must defend and indemnify against third-party IP infringement claims.
  - *Red Flags*: No IP indemnity, knowledge-qualified IP indemnity ("to vendor's knowledge").

### 3. Term & Termination

- [ ] **Term / Renewal**: What is the initial term? Auto-renewal provisions?
  - *Seaboard Standard*: Clear initial term. Auto-renewal acceptable with 30+ day opt-out notice window.
  - *Red Flags*: Evergreen with no exit, auto-renewal with <30 day opt-out window, multi-year lock-in.

- [ ] **Termination for Convenience**: Can either party terminate without cause? Notice period?
  - *Seaboard Standard*: Minimum 30 days written notice for convenience termination.
  - *Red Flags*: No convenience termination right, only vendor has convenience termination, excessive notice period (>90 days).

- [ ] **Termination for Breach**: Is there a cure period? How long?
  - *Seaboard Standard*: 30-day cure period for material breach, written notice required.
  - *Red Flags*: No cure period, cure period <15 days, immediate termination for any breach.

- [ ] **Effect of Termination**: Transition assistance? Data return/destruction? Survival clauses?
  - *Seaboard Standard*: Vendor must provide reasonable transition assistance, return or destroy Seaboard data within 30 days.
  - *Red Flags*: No data return obligation, no transition assistance, all obligations terminate immediately.

### 4. Confidentiality & Data

- [ ] **Confidentiality Duration**: How long do confidentiality obligations last?
  - *Seaboard Standard*: Minimum 2 years from disclosure; trade secrets protected indefinitely.
  - *Red Flags*: Duration <2 years, no trade secret carve-out, confidentiality ends at termination.

- [ ] **Confidentiality Scope**: What is included/excluded? Are standard exclusions present?
  - *Seaboard Standard*: Broad definition covering all non-public business, technical, and financial information. Standard exclusions for publicly known, independently developed, etc.
  - *Red Flags*: Narrow definition that excludes business data, missing standard exclusions, one-sided confidentiality.

- [ ] **Data Privacy & Security**: Are there data protection obligations? CCPA/state privacy compliance?
  - *Seaboard Standard*: Must include appropriate CCPA/state privacy protections if personal data is involved. Data breach notification within 48 hours. Security standards (SOC 2, ISO 27001, or equivalent).
  - *Red Flags*: No data protection clause when personal data is involved, no breach notification timeline, no security standards.

- [ ] **Data Ownership & Use**: Who owns the data? Can the vendor use Seaboard's data?
  - *Seaboard Standard*: Seaboard retains full ownership of its data. Vendor may only use data to perform services.
  - *Red Flags*: Vendor claims rights to use data for analytics, benchmarking, AI training, or other purposes beyond service delivery.

### 5. Commercial Terms

- [ ] **Payment Terms**: Net payment period? Late payment penalties?
  - *Seaboard Standard*: Net 30-60 days acceptable from receipt of proper invoice.
  - *Red Flags*: Net <30, excessive late fees (>1.5%/month), payment acceleration clauses.

- [ ] **Price Escalation**: Are there price increase provisions? Caps?
  - *Seaboard Standard*: Annual increases capped at CPI or 3%, whichever is less. 60-day advance notice.
  - *Red Flags*: Unlimited price increases, increases at vendor's sole discretion, no advance notice.

- [ ] **Audit Rights**: Can Seaboard audit vendor invoices and compliance?
  - *Seaboard Standard*: Annual audit right with reasonable notice (30 days). Vendor bears cost if overcharge >5%.
  - *Red Flags*: No audit rights, vendor can charge for audits, audit limited to once per term.

### 6. Legal & Compliance

- [ ] **Governing Law / Jurisdiction**: Which state's law governs? Venue for disputes?
  - *Seaboard Standard*: Kansas law preferred. Neighboring states (Missouri, Oklahoma, Colorado, Nebraska) acceptable.
  - *Red Flags*: Distant state (California, New York), foreign jurisdiction, mandatory arbitration without carve-outs.

- [ ] **Dispute Resolution**: Litigation, arbitration, or mediation? Mandatory steps?
  - *Seaboard Standard*: Escalation ladder preferred (negotiation → mediation → litigation). If arbitration, must allow injunctive relief carve-out.
  - *Red Flags*: Binding arbitration with no injunctive relief carve-out, waiver of jury trial without negotiation, class action waiver when not applicable.

- [ ] **Force Majeure**: Is force majeure addressed? Reasonable scope?
  - *Seaboard Standard*: Should include standard force majeure with right to terminate if event exceeds 90 days.
  - *Red Flags*: No force majeure clause, overly broad definition (includes economic hardship), no termination right for extended events.

- [ ] **Assignment / Change of Control**: Can either party assign without consent?
  - *Seaboard Standard*: No assignment without prior written consent, except to affiliates or in connection with merger/acquisition.
  - *Red Flags*: Vendor can freely assign, no change-of-control notification, assignment includes Seaboard's data.

- [ ] **Compliance / Anti-Corruption**: Regulatory compliance representations?
  - *Seaboard Standard*: Vendor must comply with all applicable laws, including FCPA, anti-bribery, and export controls.
  - *Red Flags*: No compliance representation, missing FCPA language for international vendors.

### 7. Operational Protections

- [ ] **SLA / Performance Standards**: Are performance metrics defined? Remedies for failure?
  - *Seaboard Standard*: Clear uptime/response time SLAs with service credits for failure. Chronic failure = termination right.
  - *Red Flags*: No SLAs, "commercially reasonable efforts" only, no remedies for poor performance.

- [ ] **Subcontracting**: Can the vendor subcontract? Approval required?
  - *Seaboard Standard*: Prior written approval required. Vendor remains responsible for subcontractor performance.
  - *Red Flags*: Unlimited subcontracting, no approval requirement, vendor not liable for subcontractor acts.

- [ ] **Representations & Warranties**: Are there meaningful warranties?
  - *Seaboard Standard*: Warranty that services will be performed professionally, in compliance with law, and conform to specifications.
  - *Red Flags*: Services provided "AS IS", disclaimer of all warranties, warranty period <12 months.

---

## ADDITIONAL DISCOVERY

After completing the mandatory checklist above, identify any OTHER risks, unusual provisions, or noteworthy clauses not covered by the checklist. This includes but is not limited to:

- Non-compete or exclusivity provisions
- Most favored customer/pricing clauses
- Benchmark rights
- Step-in rights
- Unusual definitions that modify standard legal meanings
- Provisions that conflict with each other within the document
- Missing standard boilerplate (entire agreement, severability, waiver, notices)

---

## SCORING GUIDANCE

When calculating the overall risk score, weight the mandatory checklist items as follows:

| Category | Weight | Notes |
|----------|--------|-------|
| Liability & Indemnification | 25% | Highest financial exposure |
| IP Ownership | 10% | Critical for custom development work |
| Term & Termination | 15% | Operational flexibility |
| Confidentiality & Data | 20% | Regulatory and reputational risk |
| Commercial Terms | 10% | Financial planning impact |
| Legal & Compliance | 10% | Jurisdictional and regulatory risk |
| Operational Protections | 10% | Day-to-day performance risk |

**Missing clauses** should be scored as if the worst-case interpretation applies. A contract with no liability cap should score as critically risky on that dimension.
