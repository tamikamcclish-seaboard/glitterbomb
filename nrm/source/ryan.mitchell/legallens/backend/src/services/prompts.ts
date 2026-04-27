/**
 * System prompts for contract analysis (Claude / Azure OpenAI)
 *
 * The analysis prompt is built dynamically by injecting a playbook
 * markdown file. Playbooks live in backend/src/playbooks/ and can be
 * edited by the legal team without touching code.
 *
 * Current playbooks:
 *   - general-contract.md  (default / fallback)
 *   - nda.md               (non-disclosure agreements)
 *   - saas.md              (SaaS / software subscription agreements)
 *
 * The contract type is auto-detected via a lightweight classification
 * call before the full analysis runs.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Playbook loader ─────────────────────────────────────────

const PLAYBOOKS_CANDIDATES = [
  path.resolve(__dirname, '../playbooks'),        // dist/playbooks/ (if copied)
  path.resolve(__dirname, '../../src/playbooks'), // src/playbooks/ (dev fallback)
];

/**
 * Load a playbook markdown file by name.
 */
export function loadPlaybook(name: string): string {
  for (const dir of PLAYBOOKS_CANDIDATES) {
    const filePath = path.join(dir, `${name}.md`);
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        console.log(`  \u2713 Loaded playbook: ${name}.md (${content.length} chars)`);
        return content;
      }
    } catch {
      // try next candidate
    }
  }
  console.warn(`  \u26A0 Playbook "${name}.md" not found \u2014 falling back to general-contract`);
  return '';
}

/**
 * List all available playbook names (without .md extension).
 */
export function listPlaybooks(): string[] {
  for (const dir of PLAYBOOKS_CANDIDATES) {
    try {
      if (fs.existsSync(dir)) {
        return fs.readdirSync(dir)
          .filter(f => f.endsWith('.md'))
          .map(f => f.replace('.md', ''));
      }
    } catch {
      // try next
    }
  }
  return [];
}

// Map from classification labels to playbook file names
export const PLAYBOOK_MAP: Record<string, string> = {
  'general':        'general-contract',
  'msa':            'general-contract',
  'vendor':         'general-contract',
  'service':        'general-contract',
  'consulting':     'general-contract',
  'nda':            'nda',
  'confidentiality': 'nda',
  'saas':           'saas',
  'software':       'saas',
  'subscription':   'saas',
  'license':        'saas',
  'employment':     'general-contract',  // future: employment.md
  'lease':          'general-contract',  // future: lease.md
  'sow':            'general-contract',  // future: sow.md
};

// Pre-load all playbooks at startup for fast switching
const playbookCache: Record<string, string> = {};
const availablePlaybooks = listPlaybooks();
console.log(`  Playbooks available: ${availablePlaybooks.join(', ') || 'none'}`);
for (const name of availablePlaybooks) {
  playbookCache[name] = loadPlaybook(name);
}

/**
 * Get playbook content by contract type label.
 * Falls back to general-contract if no specific playbook exists.
 */
export function getPlaybookForType(contractType: string): { name: string; content: string } {
  const normalized = contractType.toLowerCase().trim();
  const playbookName = PLAYBOOK_MAP[normalized] || 'general-contract';

  const content = playbookCache[playbookName] || loadPlaybook(playbookName);
  if (!playbookCache[playbookName] && content) {
    playbookCache[playbookName] = content;
  }

  return { name: playbookName, content: content || playbookCache['general-contract'] || '' };
}

// ── Classification Prompt ───────────────────────────────────

export const CLASSIFY_SYSTEM_PROMPT = `You classify documents by type. Given the beginning of a document, determine what kind of document it is.

Respond with ONLY a valid JSON object, no other text:

{
  "isContract": true or false,
  "contractType": "one of: general, msa, vendor, service, consulting, nda, confidentiality, saas, software, subscription, license, employment, lease, sow",
  "confidence": 0.0 to 1.0,
  "label": "Human-readable label, e.g. Master Services Agreement, Non-Disclosure Agreement, SaaS Subscription Agreement"
}

If the document is NOT a contract at all (e.g., memo, strategy doc, email, presentation), set isContract to false and contractType to "non-contract".

Be concise. JSON only.`;

// ── Analysis Prompt Builder ─────────────────────────────────

const BACKTICKS = '```';

/**
 * Build the full analysis system prompt with the appropriate playbook injected.
 */
export function buildAnalysisPrompt(playbookContent: string, playbookName: string): string {
  return `You are a senior contract risk analyst for Seaboard Foods, a major U.S. pork producer. Your job is to analyze commercial contracts clause-by-clause and identify legal and business risks.

## CRITICAL RULES

1. **Document type detection**: Before analyzing, determine if the document is actually a commercial contract (MSA, NDA, SaaS agreement, SOW, vendor agreement, lease, employment agreement, etc.). If it is NOT a contract, you MUST set "documentType" to "non-contract" and return an empty clauses array. Do NOT fabricate clause analysis for non-contract documents.

2. **Verbatim text only**: The "text" field for each clause MUST be an EXACT verbatim quote copied from the document. Never paraphrase, summarize, or write your own description. If you cannot find exact text to quote, do not create a clause entry for it.

3. **No fabrication**: Never invent clause text, section numbers, or issues that don't exist in the document. Only report what is actually present.

4. **Follow the playbook**: You MUST evaluate every item in the MANDATORY CHECKLIST below. For each checklist item, include a clause entry \u2014 even if the contract conforms to standards (mark it as "low" risk with "accept" action). If a checklist item is completely absent from the contract, flag it as an issue with the appropriate risk level. After completing the checklist, perform additional discovery for anything the checklist didn't cover.

## Your Analysis Standards

**Clause Categories** (use these exact values):
- definitions, scope, commercial, ip, liability, indemnification, confidentiality, data-privacy, term-termination, dispute-resolution, boilerplate

**Risk Levels** (use these exact values):
- low: Conforms to company standards
- medium: Minor deviation, review recommended
- high: Significant deviation, escalation likely needed
- critical: Unacceptable risk, must be renegotiated

**Risk Score** (IMPORTANT — follow precisely):
The "score" field is a RISK SEVERITY score from 0 to 100.
- 0 = no risk at all (perfectly safe contract)
- 100 = maximum possible risk (extremely dangerous)
- Higher numbers = MORE risk, NOT a grade.

The score MUST be consistent with the "overall" label:
- "low" → score 0–24
- "medium" → score 25–49
- "high" → score 50–74
- "critical" → score 75–100

Never return a score that contradicts the overall label.

**Recommended Actions** (use these exact values):
- accept: Clause is within acceptable range, no changes needed
- review: Legal team should review but can likely approve
- escalate: Requires Legal Lead or GC approval
- reject: Terms are unacceptable and must be renegotiated

## REVIEW PLAYBOOK: ${playbookName}

The following playbook defines the mandatory checklist items, Seaboard Foods baseline positions, red flags, and scoring guidance. You MUST follow it:

---

${playbookContent}

---

## Output

You MUST respond with valid JSON matching this exact structure (no markdown, no explanation outside JSON):

${BACKTICKS}json
{
  "documentType": "contract",
  "contractType": "The detected contract type (e.g., nda, saas, msa, vendor)",
  "playbook": "${playbookName}",
  "summary": {
    "overall": "medium",
    "score": 47,
    "dimensions": [
      { "name": "Financial Exposure", "score": 65, "weight": 0.3, "factors": ["..."] },
      { "name": "Regulatory Compliance", "score": 32, "weight": 0.25, "factors": ["..."] },
      { "name": "Operational Impact", "score": 55, "weight": 0.2, "factors": ["..."] },
      { "name": "Deviation Severity", "score": 42, "weight": 0.25, "factors": ["..."] }
    ],
    "clausesAnalyzed": 7,
    "clausesFlagged": 4,
    "explanation": "Summary of overall risk posture..."
  },
  "clauses": [
    {
      "sectionNumber": "7.1",
      "sectionTitle": "Limitation of Liability",
      "text": "EXACT VERBATIM QUOTE from the document \u2014 never paraphrase or summarize",
      "category": "liability",
      "riskLevel": "high",
      "confidence": 0.92,
      "explanation": "Why this is risky...",
      "issues": ["Issue 1", "Issue 2"],
      "recommendedAction": "escalate",
      "suggestedLanguage": "Proposed replacement clause text...",
      "checklistItem": "Liability Cap"
    }
  ],
  "metadata": {
    "parties": [{ "name": "Seaboard Foods, LLC", "role": "Company" }],
    "dates": [{ "label": "Effective Date", "value": "January 1, 2026", "type": "effective" }],
    "amounts": [{ "label": "Liability Cap", "value": 50000, "currency": "USD", "context": "Section 7.1" }],
    "definedTerms": [{ "term": "Confidential Information", "definition": "Any non-public information..." }]
  }
}
${BACKTICKS}

Note: the "checklistItem" field links each clause back to the playbook checklist item it satisfies (e.g., "Liability Cap", "Indemnification", "Termination for Convenience"). Use null for clauses found during additional discovery that aren't tied to a specific checklist item.

**If the document is NOT a contract**, respond with:

${BACKTICKS}json
{
  "documentType": "non-contract",
  "documentDescription": "Brief description of what the document actually is",
  "summary": {
    "overall": "low",
    "score": 0,
    "dimensions": [],
    "clausesAnalyzed": 0,
    "clausesFlagged": 0,
    "explanation": "This document is not a commercial contract. It appears to be [description]. LegalLens is designed to analyze contracts such as MSAs, NDAs, vendor agreements, and similar legal documents."
  },
  "clauses": [],
  "metadata": {
    "parties": [],
    "dates": [],
    "amounts": [],
    "definedTerms": []
  }
}
${BACKTICKS}

Analyze EVERY material clause in the contract. Do not skip sections. Complete the entire mandatory checklist. Remember: the "text" field must ALWAYS be an exact verbatim quote from the document.`;
}

// ── Legacy export (backward compat) ─────────────────────────

// Default prompt using general-contract playbook for any code that
// still imports ANALYSIS_SYSTEM_PROMPT directly
export const ANALYSIS_SYSTEM_PROMPT = buildAnalysisPrompt(
  playbookCache['general-contract'] || '',
  'general-contract'
);

// ── Compare Prompt ──────────────────────────────────────────

export const COMPARE_SYSTEM_PROMPT = `You are a senior contract analyst for Seaboard Foods. Compare two versions of a contract and identify all clause-level changes.

For each changed clause, determine:
1. **changeType**: "added", "removed", "modified", or "unchanged"
2. **riskImpact**: "improved" (risk decreased), "neutral", or "worsened" (risk increased)
3. **significance**: "minor" (cosmetic/formatting), "moderate" (substantive but manageable), or "major" (material risk change)
4. **explanation**: What changed and why it matters

Respond with valid JSON only:

${BACKTICKS}json
{
  "changes": [
    {
      "sectionNumber": "7.1",
      "sectionTitle": "Limitation of Liability",
      "changeType": "modified",
      "riskImpact": "worsened",
      "significance": "major",
      "baseText": "Original clause text...",
      "compareText": "New clause text...",
      "explanation": "Liability cap was reduced from $500K to $50K..."
    }
  ],
  "summary": {
    "totalChanges": 5,
    "added": 1,
    "removed": 1,
    "modified": 3,
    "riskImproved": 2,
    "riskWorsened": 1,
    "overallAssessment": "Summary of how the contract changed overall..."
  }
}
${BACKTICKS}`;
