# Clause Library Structure

## Overview

The clause library is the foundation of LegalLens's analysis capabilities. It contains pre-approved language organized by clause function, with negotiation playbooks defining fallback positions and escalation rules.

## Design Principles

1. **Clauses, Not Templates** — Atomic building blocks, not complete documents
2. **Function-First Organization** — Organized by what clauses do, not where they appear
3. **Tiered Positions** — Preferred → Fallback → Bottom Line → Unacceptable
4. **Dynamic Linking** — Updates cascade to all referencing templates
5. **Explainable Recommendations** — Every suggestion includes rationale

## Clause Library Schema

### Clause Entry

```typescript
interface ClauseEntry {
  // Identification
  id: string;                    // e.g., "LIA-003-v2"
  version: string;               // Semantic version
  previousVersions: string[];    // Version history links
  
  // Classification
  category: ClauseCategory;      // Primary functional group
  subcategory: string;           // Specific clause type
  tags: string[];                // Additional taxonomy tags
  
  // Applicability
  contractTypes: ContractType[]; // NDA, MSA, SaaS, SOW, etc.
  dealSide: DealSide;            // customer-facing, vendor-facing, bilateral
  jurisdictions: string[];       // US, EU, UK, specific states
  industries: string[];          // Optional industry-specific tags
  
  // Position
  positionTier: PositionTier;    // preferred, fallback-1, fallback-2, bottom-line, unacceptable
  riskLevel: RiskLevel;          // low, medium, high, critical
  
  // Content
  text: string;                  // The clause language
  summary: string;               // Plain English summary
  keyTerms: KeyTerm[];           // Defined terms used
  
  // Governance
  approvalRequired: ApprovalLevel; // none, legal-lead, gc, executive
  owner: string;                 // Responsible person/team
  lastReviewed: Date;
  reviewCadence: ReviewCadence;  // quarterly, semi-annual, annual
  
  // Guidance
  usageGuidance: string;         // When to use this clause
  rationale: string;             // Why this language
  negotiationTips: string;       // How to present to counterparty
  
  // Relationships
  relatedClauses: string[];      // Cross-references
  incompatibleWith: string[];    // Clauses that conflict
  requiredWith: string[];        // Must appear together
  
  // Analytics (populated by system)
  usageCount: number;
  acceptanceRate: number;        // % of times accepted without modification
  avgNegotiationCycles: number;
  
  // AI/ML
  embedding: number[];           // Vector embedding for similarity search
  aiGenerated: boolean;          // Flag if AI-created
  aiRationale?: string;          // Explanation if AI-generated
}

enum ClauseCategory {
  Definitions = 'definitions',
  Scope = 'scope',
  Commercial = 'commercial',
  IntellectualProperty = 'ip',
  Liability = 'liability',
  Indemnification = 'indemnification',
  Confidentiality = 'confidentiality',
  DataPrivacy = 'data-privacy',
  TermTermination = 'term-termination',
  DisputeResolution = 'dispute-resolution',
  Boilerplate = 'boilerplate'
}

enum PositionTier {
  Preferred = 'preferred',
  Fallback1 = 'fallback-1',
  Fallback2 = 'fallback-2',
  BottomLine = 'bottom-line',
  Unacceptable = 'unacceptable'
}

enum RiskLevel {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical'
}

enum DealSide {
  CustomerFacing = 'customer-facing',
  VendorFacing = 'vendor-facing',
  Bilateral = 'bilateral'
}
```

### Example Clause Entry

```json
{
  "id": "INDEM-001-v3",
  "version": "3.0.0",
  "previousVersions": ["INDEM-001-v2", "INDEM-001-v1"],
  
  "category": "indemnification",
  "subcategory": "mutual-indemnification",
  "tags": ["third-party-claims", "ip-infringement"],
  
  "contractTypes": ["msa", "saas", "vendor"],
  "dealSide": "bilateral",
  "jurisdictions": ["US"],
  "industries": [],
  
  "positionTier": "preferred",
  "riskLevel": "low",
  
  "text": "Each party (the \"Indemnifying Party\") shall defend, indemnify, and hold harmless the other party and its officers, directors, employees, agents, and successors (collectively, \"Indemnified Parties\") from and against any third-party claims, damages, losses, and expenses (including reasonable attorneys' fees) arising out of or relating to: (a) the Indemnifying Party's breach of this Agreement; (b) the Indemnifying Party's gross negligence or willful misconduct; or (c) any claim that the Indemnifying Party's materials infringe any intellectual property right of a third party.",
  
  "summary": "Mutual indemnification for breaches, gross negligence, and IP infringement claims. Both parties protect each other equally.",
  
  "keyTerms": [
    { "term": "Indemnifying Party", "definition": "The party providing indemnification" },
    { "term": "Indemnified Parties", "definition": "Party + officers, directors, employees, agents, successors" }
  ],
  
  "approvalRequired": "none",
  "owner": "legal-ops",
  "lastReviewed": "2026-01-15",
  "reviewCadence": "quarterly",
  
  "usageGuidance": "Use for all bilateral commercial agreements where both parties have potential liability exposure. For customer-facing SaaS, consider INDEM-002 (limited customer indemnification).",
  
  "rationale": "Mutual indemnification is industry standard for balanced commercial relationships. Limits indemnification to breach, gross negligence, and IP claims to avoid unlimited exposure.",
  
  "negotiationTips": "If counterparty requests unlimited indemnification, emphasize that mutual protection is fair and standard. If they want to remove gross negligence, push back firmly—this is a reasonable limitation.",
  
  "relatedClauses": ["LIA-001", "LIA-002"],
  "incompatibleWith": ["INDEM-005"],
  "requiredWith": [],
  
  "usageCount": 347,
  "acceptanceRate": 0.82,
  "avgNegotiationCycles": 1.3
}
```

## Playbook Structure

### Playbook Definition

```typescript
interface Playbook {
  id: string;
  name: string;
  category: ClauseCategory;
  description: string;
  
  // Clause positions
  preferredClauseId: string;
  fallbackHierarchy: FallbackPosition[];
  unacceptablePatterns: UnacceptablePattern[];
  
  // Escalation
  escalationRules: EscalationRule[];
  
  // Guidance
  negotiationStrategy: string;
  walkAwayThreshold: string;
  counterpartyResponses: CounterpartyResponse[];
  
  // Governance
  owner: string;
  lastUpdated: Date;
  approvers: string[];
}

interface FallbackPosition {
  tier: number;                  // 1, 2, 3...
  clauseId: string;
  approvalRequired: ApprovalLevel;
  conditions: string;            // When to use this fallback
  tradeoffs: string;             // What you're giving up
}

interface UnacceptablePattern {
  pattern: string;               // Regex or keyword pattern
  description: string;           // What this pattern represents
  risk: string;                  // Why it's unacceptable
  suggestedResponse: string;     // What to offer instead
}

interface EscalationRule {
  trigger: EscalationTrigger;
  threshold?: number | string;
  escalateTo: string;            // Role or person
  timeLimit: string;             // SLA for response
  autoEscalate: boolean;
}

interface CounterpartyResponse {
  scenario: string;              // "If they ask for X"
  response: string;              // "Respond with Y"
  fallbackOffer: string;         // "If rejected, offer Z"
}
```

### Example Playbook

```json
{
  "id": "playbook-liability-001",
  "name": "Limitation of Liability Playbook",
  "category": "liability",
  "description": "Negotiation guidance for liability caps and exclusions",
  
  "preferredClauseId": "LIA-001-v2",
  
  "fallbackHierarchy": [
    {
      "tier": 1,
      "clauseId": "LIA-002-v1",
      "approvalRequired": "none",
      "conditions": "Counterparty requests higher cap; deal value > $500K",
      "tradeoffs": "Increases liability cap from 12 months to 24 months of fees"
    },
    {
      "tier": 2,
      "clauseId": "LIA-003-v1",
      "approvalRequired": "legal-lead",
      "conditions": "Strategic customer; deal value > $1M",
      "tradeoffs": "Removes cap for data breach claims only"
    },
    {
      "tier": 3,
      "clauseId": "LIA-004-v1",
      "approvalRequired": "gc",
      "conditions": "Mission-critical deal; executive sponsor approval",
      "tradeoffs": "Uncapped liability for gross negligence and willful misconduct"
    }
  ],
  
  "unacceptablePatterns": [
    {
      "pattern": "unlimited liability|no limitation|uncapped",
      "description": "Unlimited liability exposure",
      "risk": "Potentially catastrophic financial exposure with no ceiling",
      "suggestedResponse": "Offer LIA-004 as absolute maximum position with GC approval"
    },
    {
      "pattern": "consequential.*damages.*included|special damages",
      "description": "Inclusion of consequential/special damages",
      "risk": "Unpredictable exposure to indirect losses",
      "suggestedResponse": "Explain industry standard excludes consequential; offer carve-out for specific scenarios only"
    }
  ],
  
  "escalationRules": [
    {
      "trigger": "deal-value",
      "threshold": 5000000,
      "escalateTo": "gc",
      "timeLimit": "24 hours",
      "autoEscalate": true
    },
    {
      "trigger": "deviation-tier",
      "threshold": 3,
      "escalateTo": "legal-lead",
      "timeLimit": "4 hours",
      "autoEscalate": false
    },
    {
      "trigger": "customer-tier",
      "threshold": "enterprise",
      "escalateTo": "legal-lead",
      "timeLimit": "8 hours",
      "autoEscalate": true
    }
  ],
  
  "negotiationStrategy": "Start with preferred position (12-month cap). If pushed, emphasize this is standard for SaaS. Only move to Tier 1 if they provide specific justification. Never volunteer higher positions.",
  
  "walkAwayThreshold": "If counterparty insists on unlimited liability with no carve-outs, escalate to GC for deal/no-deal decision. We do not accept unlimited exposure without executive sign-off.",
  
  "counterpartyResponses": [
    {
      "scenario": "Counterparty says 'Our policy requires uncapped liability'",
      "response": "Explain that uncapped liability is not standard in the industry and creates unquantifiable risk. Ask what specific concern drives this requirement.",
      "fallbackOffer": "Offer to increase cap to 24 months (Tier 1) as compromise"
    },
    {
      "scenario": "Counterparty wants to include consequential damages",
      "response": "Consequential damages are excluded industry-wide because they're unpredictable. We can discuss specific carve-outs for defined scenarios.",
      "fallbackOffer": "Offer carve-out for data breach consequential damages only, capped at $X"
    }
  ],
  
  "owner": "legal-ops",
  "lastUpdated": "2026-02-15",
  "approvers": ["gc", "cfo"]
}
```

## Category Taxonomy

### Primary Categories

| Category | Subcategories | Risk Focus |
|----------|---------------|------------|
| **Definitions** | Defined terms, interpretation rules | Ambiguity |
| **Scope** | Services, deliverables, exclusions | Overcommitment |
| **Commercial** | Payment, pricing, invoicing, taxes | Revenue recognition |
| **Intellectual Property** | Ownership, licensing, background IP | IP loss |
| **Liability** | Caps, exclusions, disclaimers | Financial exposure |
| **Indemnification** | Defense, hold harmless, procedures | Third-party claims |
| **Confidentiality** | Definition, obligations, exceptions, duration | Data leakage |
| **Data Privacy** | Processing, GDPR, security, breach notification | Regulatory |
| **Term & Termination** | Duration, renewal, termination rights, effects | Lock-in/exit |
| **Dispute Resolution** | Governing law, jurisdiction, arbitration | Litigation risk |
| **Boilerplate** | Force majeure, assignment, notices, severability | Operational |

### Industry-Specific Extensions

For Seaboard/food industry, additional categories:

| Category | Focus Areas |
|----------|-------------|
| **Food Safety** | FSMA compliance, recall procedures, traceability |
| **Quality Standards** | Specifications, testing, acceptance criteria |
| **Supply Chain** | Delivery, logistics, forecasting, inventory |
| **Regulatory** | USDA, FDA, state ag department requirements |
| **Sustainability** | Environmental, animal welfare, certifications |

## Clause Matching Algorithm

### Similarity Search

```typescript
async function findSimilarClauses(
  clauseText: string,
  options: SearchOptions
): Promise<SimilarClause[]> {
  // 1. Generate embedding for input clause
  const embedding = await embeddings.generate(clauseText);
  
  // 2. Vector similarity search
  const vectorResults = await aiSearch.search({
    vector: embedding,
    topK: 20,
    filter: buildFilter(options)
  });
  
  // 3. BM25 keyword search for exact term matching
  const keywordResults = await aiSearch.searchKeywords({
    query: extractLegalTerms(clauseText),
    topK: 20,
    filter: buildFilter(options)
  });
  
  // 4. Merge and rerank results
  const merged = mergeResults(vectorResults, keywordResults);
  const reranked = await legalReranker.rerank(merged, clauseText);
  
  // 5. Return top matches with similarity scores
  return reranked.slice(0, options.limit || 5);
}

interface SearchOptions {
  category?: ClauseCategory;
  contractTypes?: ContractType[];
  dealSide?: DealSide;
  jurisdictions?: string[];
  positionTiers?: PositionTier[];
  limit?: number;
}
```

### Deviation Detection

```typescript
interface DeviationAnalysis {
  matchedClause: ClauseEntry | null;
  matchScore: number;              // 0-1 similarity
  deviationType: DeviationType;
  deviations: Deviation[];
  riskAssessment: RiskAssessment;
  recommendedAction: RecommendedAction;
}

enum DeviationType {
  ExactMatch = 'exact-match',
  MinorDeviation = 'minor-deviation',
  MajorDeviation = 'major-deviation',
  NoMatch = 'no-match',
  Unacceptable = 'unacceptable'
}

interface Deviation {
  aspect: string;                  // e.g., "liability cap", "notice period"
  ourPosition: string;
  theirPosition: string;
  significance: 'low' | 'medium' | 'high';
  explanation: string;
}
```

## Maintenance Workflows

### Review Cadence

| Clause Type | Review Frequency | Trigger Events |
|-------------|------------------|----------------|
| High-risk (liability, indemnification) | Quarterly | Law changes, litigation |
| Medium-risk (IP, confidentiality) | Semi-annually | Industry shifts |
| Low-risk (boilerplate) | Annually | Periodic review |
| Industry-specific | Semi-annually | Regulatory changes |

### Update Process

```
1. Change Request
   └── Submitted by: Legal team, Sales, or automated monitoring
       └── Includes: Rationale, proposed language, impact assessment
           │
           ▼
2. Review
   └── Clause owner reviews
       └── Legal lead approves substantive changes
           │
           ▼
3. Testing
   └── Run against recent contracts to assess impact
       └── Identify any unintended consequences
           │
           ▼
4. Approval
   └── Required approvers sign off
       └── Version incremented
           │
           ▼
5. Deployment
   └── New version published to library
       └── Linked templates updated automatically
           │
           ▼
6. Communication
   └── Change notification sent to stakeholders
       └── Training materials updated if needed
```

### KPIs to Track

| Metric | Target | Measurement |
|--------|--------|-------------|
| First-pass acceptance rate | >80% | % contracts accepted without clause edits |
| Avg negotiation cycles | <2 | Rounds before clause agreement |
| Clause coverage | >95% | % contract types with complete libraries |
| Staleness index | <5% | % clauses past review date |
| Deviation rate | <15% | % clauses flagged as deviating |
