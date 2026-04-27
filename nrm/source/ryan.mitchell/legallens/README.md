# System Architecture

## Overview

LegalLens is a Microsoft Word add-in that provides AI-powered contract and document review capabilities. The architecture prioritizes accuracy, explainability, enterprise security, and seamless integration with existing legal workflows.

## Architecture Principles

1. **Hybrid Analysis** — Combine deterministic rules, ML classification, and LLM reasoning for maximum accuracy
2. **Zero Data Retention** — Document content is never persisted by backend services
3. **Explainability First** — Every risk flag includes citations and reasoning
4. **Office-Native UX** — All interactions occur within Word, not external applications
5. **Enterprise-Ready** — SOC 2 Type II compliant, M365 admin deployment

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                                    │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                    Microsoft Word Client                           │  │
│  │  ┌─────────────┐  ┌─────────────────────────────────────────────┐ │  │
│  │  │   Ribbon    │  │              Task Pane                       │ │  │
│  │  │  Commands   │  │  ┌─────────┐ ┌──────────┐ ┌──────────────┐  │ │  │
│  │  │             │  │  │Analysis │ │ Clause   │ │ Risk Summary │  │ │  │
│  │  │ • Analyze   │  │  │ Panel   │ │ Library  │ │    Panel     │  │ │  │
│  │  │ • Compare   │  │  │         │ │  Panel   │ │              │  │ │  │
│  │  │ • Settings  │  │  └─────────┘ └──────────┘ └──────────────┘  │ │  │
│  │  └─────────────┘  └─────────────────────────────────────────────┘ │  │
│  │                              │                                     │  │
│  │                    ┌─────────┴─────────┐                          │  │
│  │                    │    Office.js      │                          │  │
│  │                    │  (WordApi 1.7+)   │                          │  │
│  │                    └─────────┬─────────┘                          │  │
│  │                              │                                     │  │
│  │  ┌───────────────────────────┴────────────────────────────────┐   │  │
│  │  │              Document Interaction Layer                     │   │  │
│  │  │  • Content Extraction    • Comments API                    │   │  │
│  │  │  • Content Controls      • Track Changes                   │   │  │
│  │  │  • Range Selection       • Custom XML Parts                │   │  │
│  │  └────────────────────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTPS (TLS 1.3)
                                    │ Bearer Token (Entra ID)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          SERVICE LAYER                                   │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                    Azure API Management                            │  │
│  │  • Rate Limiting  • Token Validation  • Request Routing           │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                    │                                     │
│         ┌──────────────────────────┼──────────────────────────┐         │
│         │                          │                          │         │
│         ▼                          ▼                          ▼         │
│  ┌─────────────┐          ┌─────────────┐          ┌─────────────┐     │
│  │  Analysis   │          │   Clause    │          │   Compare   │     │
│  │  Function   │          │   Library   │          │   Function  │     │
│  │             │          │   Function  │          │             │     │
│  └──────┬──────┘          └──────┬──────┘          └──────┬──────┘     │
│         │                        │                        │             │
│         └────────────────────────┼────────────────────────┘             │
│                                  │                                       │
│  ┌───────────────────────────────┴───────────────────────────────────┐  │
│  │                    Analysis Pipeline                               │  │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐              │  │
│  │  │ Rules   │→ │   ML    │→ │   RAG   │→ │   LLM   │              │  │
│  │  │ Engine  │  │Classifier│  │Retrieval│  │Analysis │              │  │
│  │  └─────────┘  └─────────┘  └─────────┘  └─────────┘              │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          DATA LAYER                                      │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐         │
│  │  Azure Cosmos   │  │  Azure AI       │  │  Azure Key      │         │
│  │  DB             │  │  Search         │  │  Vault          │         │
│  │                 │  │                 │  │                 │         │
│  │ • Clause Library│  │ • Clause        │  │ • API Keys      │         │
│  │ • Playbooks     │  │   Embeddings    │  │ • Secrets       │         │
│  │ • User Prefs    │  │ • Semantic      │  │ • Certificates  │         │
│  │ • Audit Logs    │  │   Search Index  │  │                 │         │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Component Details

### Client Layer

#### Office.js Add-in

**Technology:** TypeScript, React 18, Fluent UI React v9

The add-in runs as a web application hosted in an iframe within Word. It uses Office.js APIs to interact with the document and presents UI through:

1. **Ribbon Commands** — Quick-access buttons for common actions
2. **Task Pane** — Primary UI for analysis results and interactions
3. **In-Document UI** — Comments, content controls, annotations

**Key Office.js APIs Used:**

| API | Purpose | Requirement Set |
|-----|---------|-----------------|
| `document.body` | Extract full document content | WordApi 1.1 |
| `body.paragraphs` | Iterate paragraphs for clause detection | WordApi 1.1 |
| `body.search()` | Find specific patterns/text | WordApi 1.1 |
| `range.insertComment()` | Add analysis annotations | WordApi 1.4 |
| `ContentControl` | Mark and track analyzed sections | WordApi 1.1 |
| `document.customXmlParts` | Store analysis metadata | WordApi 1.4 |
| `body.getOoxml()` | Export for server-side processing | WordApi 1.1 |

**Auto-Launch Capability:**

The add-in can automatically activate when documents are opened using the `LaunchEvent` extension point, enabling passive document scanning without user initiation.

### Service Layer

#### Azure Functions (Serverless Backend)

**Technology:** Node.js 20, TypeScript, Azure Functions v4

All backend logic runs as serverless functions with automatic scaling:

| Function | Trigger | Purpose |
|----------|---------|---------|
| `analyzeDocument` | HTTP POST | Main analysis pipeline |
| `compareVersions` | HTTP POST | Document diff and change detection |
| `getClauseLibrary` | HTTP GET | Retrieve clause library for category |
| `updatePlaybook` | HTTP PUT | Admin: update playbook rules |
| `getAnalysisHistory` | HTTP GET | Retrieve past analysis metadata |

#### Analysis Pipeline

The pipeline processes documents through four sequential layers:

```
Document → [Rules] → [ML] → [RAG] → [LLM] → Analysis Results
              │         │       │        │
              ▼         ▼       ▼        ▼
          Extracted  Category  Similar  Risk
            Data    + Type    Clauses  Assessment
```

**Layer 1: Rules Engine**
- Deterministic extraction of structured data
- Parties, dates, monetary values, defined terms
- Regex and NLP-based pattern matching
- 100% precision, limited recall
- No hallucination risk

**Layer 2: ML Classification**
- Trained classifiers for clause categorization
- Categories: Indemnification, Liability, IP, Termination, etc.
- Confidence scores for each classification
- Handles ambiguous clause boundaries

**Layer 3: RAG Retrieval**
- Vector similarity search against clause library
- Legal-aware chunking preserving clause boundaries
- Hybrid retrieval: semantic + BM25 keyword matching
- Returns top-k similar clauses with metadata

**Layer 4: LLM Analysis**
- Claude API for nuanced interpretation
- Constrained to source material (clause library + document)
- Generates risk assessments with explanations
- Suggests fallback language from playbook

### Data Layer

#### Azure Cosmos DB

**Purpose:** Persistent storage for clause library, playbooks, and configuration

**Collections:**

```javascript
// Clause Library
{
  "id": "clause-lib-001",
  "category": "indemnification",
  "subcategory": "mutual",
  "positionTier": "preferred",
  "text": "Each party shall indemnify...",
  "contractTypes": ["msa", "saas", "vendor"],
  "dealSide": "bilateral",
  "jurisdiction": "US",
  "riskLevel": "low",
  "approvalRequired": "none",
  "owner": "legal-ops",
  "lastReviewed": "2026-01-15",
  "version": "3.1",
  "embedding": [0.123, -0.456, ...] // 1536 dimensions
}

// Playbook
{
  "id": "playbook-indem-001",
  "category": "indemnification",
  "preferredClauseId": "clause-lib-001",
  "fallbacks": [
    { "tier": 1, "clauseId": "clause-lib-002", "approvalRequired": "none" },
    { "tier": 2, "clauseId": "clause-lib-003", "approvalRequired": "legal-lead" },
    { "tier": 3, "clauseId": "clause-lib-004", "approvalRequired": "gc" }
  ],
  "unacceptablePatterns": ["unlimited liability", "sole indemnification"],
  "escalationRules": {...},
  "negotiationGuidance": "..."
}

// Audit Log (metadata only)
{
  "id": "audit-001",
  "timestamp": "2026-03-03T10:30:00Z",
  "userId": "user@company.com",
  "action": "analyze_document",
  "documentHash": "sha256:abc123...", // Hash only, not content
  "clausesAnalyzed": 47,
  "risksIdentified": 3,
  "duration": 2.3
}
```

#### Azure AI Search

**Purpose:** Vector similarity search for clause matching

**Index Configuration:**

```json
{
  "name": "clause-embeddings",
  "fields": [
    { "name": "id", "type": "Edm.String", "key": true },
    { "name": "text", "type": "Edm.String", "searchable": true },
    { "name": "category", "type": "Edm.String", "filterable": true },
    { "name": "embedding", "type": "Collection(Edm.Single)", "dimensions": 1536 },
    { "name": "metadata", "type": "Edm.ComplexType" }
  ],
  "vectorSearch": {
    "algorithms": [{ "name": "hnsw", "kind": "hnsw" }],
    "profiles": [{ "name": "clause-profile", "algorithm": "hnsw" }]
  }
}
```

## Data Flow

### Document Analysis Flow

```
1. User clicks "Analyze Document" in Word
                    │
                    ▼
2. Task pane extracts document content via Office.js
   body.getOoxml() → full document structure
                    │
                    ▼
3. Content sent to /api/analyzeDocument (HTTPS + Bearer Token)
   POST { content: "<ooxml>...", options: {...} }
                    │
                    ▼
4. Rules Engine extracts structured data
   → parties, dates, amounts, defined terms
                    │
                    ▼
5. ML Classifier categorizes each clause
   → indemnification, liability, IP, etc.
                    │
                    ▼
6. RAG retrieves similar clauses from library
   → vector search + keyword matching
                    │
                    ▼
7. LLM analyzes each flagged clause
   → risk assessment, deviation detection, suggestions
                    │
                    ▼
8. Results returned to client
   { clauses: [...], summary: {...}, score: "yellow" }
                    │
                    ▼
9. Task pane displays results
   → risk summary, clause list, suggested actions
                    │
                    ▼
10. User can insert comments on flagged ranges
    range.insertComment() via Office.js
```

### Version Comparison Flow

```
1. User opens two versions of a contract
                    │
                    ▼
2. Both documents extracted via Office.js
                    │
                    ▼
3. Content sent to /api/compareVersions
                    │
                    ▼
4. Structural diff identifies changed sections
                    │
                    ▼
5. Semantic analysis flags substantive changes
   (vs. formatting/whitespace changes)
                    │
                    ▼
6. Risk impact assessment for each change
                    │
                    ▼
7. Results displayed in comparison view
   → side-by-side with highlighted changes
```

## Integration Points

### Microsoft 365 Integration

| Integration | Purpose |
|-------------|---------|
| **Entra ID SSO** | Single sign-on, no separate login |
| **Microsoft Graph** | User profile, org data |
| **Purview Sensitivity Labels** | Inherit document classification |
| **SharePoint** | Document storage integration |
| **Teams** | Share analysis results to channels |

### External Systems

| System | Integration Method |
|--------|-------------------|
| **CLM Systems** | REST API webhooks |
| **Document Management** | SharePoint/Box/Dropbox connectors |
| **E-Signature** | DocuSign/Adobe Sign status |
| **Matter Management** | Custom API integration |

## Scalability Considerations

### Expected Load

| Metric | MVP | Scale |
|--------|-----|-------|
| Concurrent users | 50 | 5,000 |
| Documents/day | 200 | 20,000 |
| Avg document size | 50 pages | 200 pages |
| Clauses/document | 30 | 150 |
| Response time | <5s | <10s |

### Scaling Strategy

1. **Azure Functions** — Auto-scale based on queue depth
2. **Cosmos DB** — Autoscale throughput (RU/s)
3. **AI Search** — Replica scaling for query throughput
4. **LLM API** — Rate limiting + queue for burst handling
5. **CDN** — Static assets served from Azure CDN

## Monitoring & Observability

### Metrics

- Request latency (p50, p95, p99)
- Analysis accuracy (human feedback loop)
- LLM token usage and costs
- Error rates by function
- User engagement (features used)

### Logging

- Application Insights for telemetry
- Structured logging with correlation IDs
- **No document content in logs** — metadata only

### Alerting

- Error rate threshold alerts
- Latency degradation alerts
- Cost anomaly detection
- Security event alerts
