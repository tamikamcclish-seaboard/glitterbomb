# LLM Orchestration Design

## Overview

LegalLens uses a hybrid analysis pipeline combining deterministic rules, machine learning classification, retrieval-augmented generation (RAG), and large language model reasoning. This multi-layer approach maximizes accuracy while minimizing hallucination risk.

## The Hallucination Problem

**Critical Context:** Legal AI hallucination is a documented crisis:

- Specialized legal AI systems hallucinate on **17-34%** of queries
- General-purpose LLMs hit **69-88%** error rates on legal questions
- **200+ documented cases** of fabricated citations reaching judges (2025)
- **66+ court sanctions** with fines up to $31,000

**LegalLens mitigation:** Every output must be grounded in source material (document text + clause library). The LLM is never asked to generate legal knowledge from training data alone.

## Analysis Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        HYBRID ANALYSIS PIPELINE                          │
└─────────────────────────────────────────────────────────────────────────┘

     Document Input
          │
          ▼
┌─────────────────┐
│   LAYER 1       │    • Deterministic extraction
│   Rules Engine  │    • Parties, dates, amounts, defined terms
│                 │    • Regex + NLP patterns
│   ✓ 100% precise│    • Zero hallucination risk
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   LAYER 2       │    • Trained classifiers
│   ML Classifier │    • Clause type categorization
│                 │    • Confidence scoring
│   ✓ High recall │    • Handles ambiguous boundaries
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   LAYER 3       │    • Vector similarity search
│   RAG Retrieval │    • Compare against clause library
│                 │    • Hybrid: semantic + BM25
│   ✓ Grounded    │    • Returns similar clauses + metadata
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   LAYER 4       │    • Claude API for interpretation
│   LLM Analysis  │    • Constrained to source material
│                 │    • Risk assessment + suggestions
│   ✓ Explainable │    • Citations required
└────────┬────────┘
         │
         ▼
     Analysis Results
```

## Layer 1: Rules Engine

### Purpose

Extract structured data with 100% precision. No ML or LLM involved—pure deterministic logic.

### Extraction Targets

| Data Type | Extraction Method | Example |
|-----------|-------------------|---------|
| Parties | NER + pattern matching | "Seaboard Foods, LLC" |
| Effective Date | Date regex + context | "January 1, 2026" |
| Term Duration | Duration patterns | "36 months", "3 years" |
| Monetary Values | Currency regex | "$1,000,000", "€500K" |
| Defined Terms | Capitalization + quotes | "Services", "Confidential Information" |
| Section Headers | Numbering + formatting | "Section 5.2(a)" |
| Cross-References | Internal link patterns | "as defined in Section 2" |

### Implementation

```typescript
interface RulesEngineResult {
  parties: Party[];
  dates: ExtractedDate[];
  amounts: MonetaryAmount[];
  definedTerms: DefinedTerm[];
  structure: DocumentStructure;
  crossReferences: CrossReference[];
}

class RulesEngine {
  private extractors: Extractor[] = [
    new PartyExtractor(),
    new DateExtractor(),
    new AmountExtractor(),
    new DefinedTermExtractor(),
    new StructureExtractor(),
    new CrossReferenceExtractor()
  ];
  
  async extract(document: ParsedDocument): Promise<RulesEngineResult> {
    const results = await Promise.all(
      this.extractors.map(e => e.extract(document))
    );
    return this.merge(results);
  }
}
```

## Layer 2: ML Classification

### Purpose

Categorize document segments into clause types with confidence scores. Handles ambiguous clause boundaries and multi-category clauses.

### Model Architecture

```
Input: Clause Text
         │
         ▼
┌─────────────────┐
│  Transformer    │    Legal-BERT or similar
│  Encoder        │    Fine-tuned on contract corpus
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Multi-Label    │    Multiple categories per clause
│  Classifier     │    Confidence per category
└────────┬────────┘
         │
         ▼
Output: { category: string, confidence: number }[]
```

### Training Data

| Source | Size | Use |
|--------|------|-----|
| CUAD Dataset | 510 contracts, 13K annotations | Initial training |
| Internal Contracts | 5,000+ agreements | Fine-tuning |
| Active Learning | Ongoing | Continuous improvement |

### Classification Output

```typescript
interface ClassificationResult {
  segments: ClassifiedSegment[];
}

interface ClassifiedSegment {
  text: string;
  startOffset: number;
  endOffset: number;
  classifications: Classification[];
}

interface Classification {
  category: ClauseCategory;
  confidence: number;  // 0.0 - 1.0
  secondaryCategories?: ClauseCategory[];
}
```

## Layer 3: RAG Retrieval

### Purpose

Find similar clauses in the library to ground LLM analysis. Ensures all comparisons reference actual organizational standards.

### Legal-Aware Chunking

Unlike generic RAG, legal documents require structure-aware chunking:

```typescript
interface LegalChunk {
  text: string;
  context: ChunkContext;
  embedding: number[];
}

interface ChunkContext {
  documentType: string;      // "MSA", "NDA", "SaaS Agreement"
  sectionNumber: string;     // "5.2(a)"
  sectionTitle: string;      // "Limitation of Liability"
  clauseCategory: string;    // From Layer 2 classification
  jurisdiction: string;      // If determinable
  parties: string[];         // Relevant parties
}

// Context is prepended to chunk before embedding
function createEmbeddingInput(chunk: LegalChunk): string {
  return `
Document Type: ${chunk.context.documentType}
Section: ${chunk.context.sectionNumber} - ${chunk.context.sectionTitle}
Category: ${chunk.context.clauseCategory}

${chunk.text}
  `.trim();
}
```

### Hybrid Retrieval

```typescript
async function hybridRetrieve(
  query: string,
  context: SearchContext
): Promise<RetrievalResult[]> {
  // Semantic search via vector similarity
  const semanticResults = await vectorSearch({
    embedding: await embed(query),
    filter: buildFilter(context),
    topK: 20
  });
  
  // Keyword search for exact legal terms
  const keywordResults = await bm25Search({
    query: extractLegalTerms(query),
    filter: buildFilter(context),
    topK: 20
  });
  
  // Reciprocal Rank Fusion
  const fused = reciprocalRankFusion(semanticResults, keywordResults);
  
  // Legal reranking
  const reranked = await legalReranker.rerank(fused, query, {
    jurisdictionWeight: 0.3,
    recencyWeight: 0.2,
    precedentWeight: 0.2,
    specificityWeight: 0.3
  });
  
  return reranked.slice(0, 10);
}
```

### Retrieval Quality Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Precision@5 | >0.8 | Relevant clauses in top 5 |
| Recall@10 | >0.9 | All relevant clauses in top 10 |
| MRR | >0.7 | Mean reciprocal rank of first relevant |

## Layer 4: LLM Analysis

### Purpose

Nuanced interpretation, risk assessment, and natural language explanations. Strictly constrained to source material.

### Prompt Architecture

```typescript
const SYSTEM_PROMPT = `You are a legal document analyst for enterprise contract review.

CRITICAL CONSTRAINTS:
1. Base ALL analysis on the provided document text and clause library excerpts
2. NEVER fabricate case citations, legal references, or regulatory requirements
3. ALWAYS cite specific text from the document or clause library
4. If uncertain, explicitly state uncertainty with confidence level
5. Recommend escalation when risk is unclear

OUTPUT REQUIREMENTS:
- Risk Level: [Low/Medium/High/Critical]
- Confidence: [0.0-1.0 with explanation]
- Analysis: [Plain English, max 3 sentences]
- Source Citation: [Exact quote from document or library]
- Recommended Action: [Accept/Review/Escalate/Reject]
- Suggested Language: [From clause library only, with ID]`;

function buildAnalysisPrompt(
  clause: ExtractedClause,
  similarClauses: ClauseEntry[],
  playbook: Playbook
): string {
  return `
## Document Clause
"${clause.text}"

## Similar Clauses from Library
${similarClauses.map(c => `
[${c.id}] (${c.positionTier}):
"${c.text}"
Risk Level: ${c.riskLevel}
`).join('\n')}

## Playbook Position
Preferred: ${playbook.preferredClauseId}
Fallbacks: ${playbook.fallbackHierarchy.map(f => f.clauseId).join(' → ')}

## Analysis Task
1. Does the document clause match any library clause?
2. If deviation, what specifically differs?
3. What is the risk of this deviation?
4. What is the recommended action?
5. If suggesting alternative language, cite the specific clause ID.
`;
}
```

### Response Validation

```typescript
interface LLMResponse {
  riskLevel: RiskLevel;
  confidence: number;
  confidenceExplanation: string;
  analysis: string;
  sourceCitation: string;
  recommendedAction: RecommendedAction;
  suggestedClauseId?: string;
  suggestedLanguage?: string;
}

function validateResponse(response: LLMResponse): ValidationResult {
  const errors: string[] = [];
  
  // Ensure confidence is bounded
  if (response.confidence < 0 || response.confidence > 1) {
    errors.push('Confidence must be between 0 and 1');
  }
  
  // Require source citation
  if (!response.sourceCitation || response.sourceCitation.length < 10) {
    errors.push('Source citation required');
  }
  
  // Validate suggested clause exists in library
  if (response.suggestedClauseId) {
    const exists = await clauseLibrary.exists(response.suggestedClauseId);
    if (!exists) {
      errors.push(`Suggested clause ${response.suggestedClauseId} not found`);
    }
  }
  
  return { valid: errors.length === 0, errors };
}
```

### Hallucination Mitigation

| Technique | Implementation |
|-----------|----------------|
| **Source Grounding** | All analysis must cite document text or clause library |
| **Constrained Output** | Suggested language must come from library (by ID) |
| **Confidence Scoring** | Explicit uncertainty quantification |
| **Response Validation** | Programmatic checks on LLM output |
| **Human-in-Loop** | High-risk flags require human review |

## Risk Scoring

### Composite Risk Model

```typescript
interface RiskScore {
  overall: RiskLevel;
  confidence: number;
  dimensions: RiskDimension[];
  explanation: string;
}

interface RiskDimension {
  name: string;
  score: number;       // 0-100
  weight: number;      // Relative importance
  factors: string[];   // Contributing factors
}

function calculateRiskScore(
  clause: ExtractedClause,
  analysis: LLMResponse,
  context: ContractContext
): RiskScore {
  const dimensions: RiskDimension[] = [
    {
      name: 'Financial Exposure',
      score: assessFinancialRisk(clause, context),
      weight: 0.3,
      factors: ['liability cap', 'indemnification scope']
    },
    {
      name: 'Regulatory Compliance',
      score: assessComplianceRisk(clause, context),
      weight: 0.25,
      factors: ['data privacy', 'industry regulations']
    },
    {
      name: 'Operational Impact',
      score: assessOperationalRisk(clause, context),
      weight: 0.2,
      factors: ['termination rights', 'SLAs', 'exclusivity']
    },
    {
      name: 'Deviation Severity',
      score: assessDeviationSeverity(clause, analysis),
      weight: 0.25,
      factors: ['distance from preferred', 'missing protections']
    }
  ];
  
  const weightedScore = dimensions.reduce(
    (sum, d) => sum + d.score * d.weight, 0
  );
  
  return {
    overall: scoreToLevel(weightedScore),
    confidence: analysis.confidence,
    dimensions,
    explanation: generateExplanation(dimensions)
  };
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 75) return RiskLevel.Critical;
  if (score >= 50) return RiskLevel.High;
  if (score >= 25) return RiskLevel.Medium;
  return RiskLevel.Low;
}
```

### Risk Visualization

```
┌─────────────────────────────────────────────────────────┐
│  RISK ASSESSMENT: Section 8.1 - Limitation of Liability │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Overall Risk: ████████████░░░░░░░░ HIGH (68/100)      │
│  Confidence: 0.85                                       │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Financial Exposure  ████████████████░░░░ 78     │   │
│  │ Regulatory Risk     ████████░░░░░░░░░░░░ 42     │   │
│  │ Operational Impact  ██████████████░░░░░░ 65     │   │
│  │ Deviation Severity  ████████████████████ 89     │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  Key Issues:                                            │
│  • Liability cap at $50K (our minimum: $500K)          │
│  • Missing carve-out for gross negligence              │
│  • No mutual limitation                                 │
│                                                         │
│  Recommended Action: ESCALATE to Legal Lead            │
│                                                         │
│  Suggested Alternative: LIA-003-v2                     │
│  "Each party's total liability... capped at the        │
│   greater of $500,000 or 12 months of fees paid..."   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## LLM Provider Integration

### Anthropic Claude Configuration

```typescript
interface ClaudeConfig {
  model: 'claude-sonnet-4-20250514' | 'claude-opus-4-20250514';
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
}

const ANALYSIS_CONFIG: ClaudeConfig = {
  model: 'claude-sonnet-4-20250514',  // Balance of speed/quality
  maxTokens: 2048,
  temperature: 0.1,  // Low temperature for consistency
  systemPrompt: SYSTEM_PROMPT
};

const COMPLEX_ANALYSIS_CONFIG: ClaudeConfig = {
  model: 'claude-opus-4-20250514',  // For complex multi-clause analysis
  maxTokens: 4096,
  temperature: 0.1,
  systemPrompt: SYSTEM_PROMPT
};
```

### Rate Limiting & Queueing

```typescript
class LLMOrchestrator {
  private queue: PQueue;
  private rateLimiter: RateLimiter;
  
  constructor() {
    this.queue = new PQueue({ concurrency: 10 });
    this.rateLimiter = new RateLimiter({
      tokensPerMinute: 100000,
      requestsPerMinute: 500
    });
  }
  
  async analyze(request: AnalysisRequest): Promise<AnalysisResult> {
    return this.queue.add(async () => {
      await this.rateLimiter.acquire(estimateTokens(request));
      return this.executeAnalysis(request);
    });
  }
}
```

## Accuracy Benchmarking

### Evaluation Dataset

| Dataset | Size | Purpose |
|---------|------|---------|
| CUAD Test Set | 200 contracts | Standard benchmark |
| Internal Gold Set | 100 contracts | Organization-specific |
| Adversarial Set | 50 contracts | Edge cases, ambiguities |

### Metrics

| Metric | Target | Description |
|--------|--------|-------------|
| Clause Detection F1 | >0.90 | Precision/recall for clause identification |
| Category Accuracy | >0.85 | Correct clause categorization |
| Risk Level Accuracy | >0.80 | Correct risk assessment |
| Hallucination Rate | <5% | Unsourced claims in output |
| Latency P95 | <5s | 95th percentile response time |

### Continuous Evaluation

```typescript
// Run benchmarks on every model/prompt change
async function runBenchmark(): Promise<BenchmarkReport> {
  const testCases = await loadTestCases('evaluation/gold-set');
  
  const results = await Promise.all(
    testCases.map(async (tc) => {
      const prediction = await pipeline.analyze(tc.document);
      return evaluate(prediction, tc.groundTruth);
    })
  );
  
  return generateReport(results);
}
```
