import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { app } from '@azure/functions';
import { OpenAIClient, AzureKeyCredential } from '@azure/openai';

const ALLOWED_LENSES = ['ops', 'acctg', 'sales'] as const;
const ALLOWED_TONES = ['formal', 'conversational', 'executive'] as const;
const ALLOWED_LENGTHS = ['brief', 'standard'] as const;
const MAX_WORDS = 3000;

const LENS_LABELS: Record<string, string> = {
  ops: 'Operations',
  acctg: 'Accounting / Finance',
  sales: 'Sales / Marketing',
};

const SYSTEM_PROMPT = `You are a communication translator for an IT modernization program. Your job is to take a technical update and rewrite it for specific business audiences.

Follow the Stakeholder Communication Guide below strictly:

## Operations Lens
Primary need: predictability and flow.
Focus on: when work can or cannot occur; what teams should plan around (timing, windows, cutoffs); what has changed from prior assumptions; how they will know if something changes again.
Good communication answers: "What should I plan my people and processes around?" and "Is this stable, or still changing?"
Avoid: deep technical explanations; root-cause analysis unless it affects planning.

## Accounting / Finance Lens
Primary need: accuracy, consistency, and controls.
Focus on: whether data completeness or accuracy is impacted; any effect on cutoffs, reconciliation, or reporting; whether controls, audit posture, or SOX considerations change.
Good communication answers: "Does this affect the numbers?" and "Does this introduce risk to reporting or controls?"
Avoid: operational detail that does not affect financial outcomes.

## Sales / Marketing Lens
Primary need: customer commitments and messaging.
Focus on: impact (or lack of impact) to customer commitments; availability, reporting, or timing that affects customers; whether messaging or expectations need to change.
Good communication answers: "Does this affect what we tell customers?" and "Is there any customer-facing impact?"
Avoid: internal system mechanics; operational nuances that do not affect commitments.

## Shared Principle
Technical correctness alone is not enough. Business partners need clarity they can plan around.

## Instructions
- Produce ONLY the requested lens translations.
- Each translation must stand alone — do not reference other lenses.
- Match the requested tone and length precisely.
- Do not include technical jargon, acronyms, or system names unless they are essential for the audience.
- Output valid JSON only. No markdown, no code fences, no commentary.`;

function getWordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function buildUserPrompt(
  text: string,
  lenses: string[],
  tone: string,
  length: string,
): string {
  const toneDesc =
    tone === 'formal'
      ? 'formal and professional'
      : tone === 'conversational'
        ? 'conversational and approachable'
        : 'executive summary — concise, high-level, decision-oriented';

  const lengthDesc =
    length === 'brief' ? '2-3 sentences' : 'one full paragraph';

  const lensNames = lenses.map((l) => LENS_LABELS[l]).join(', ');

  return `Translate the following technical update for these audiences: ${lensNames}.

Tone: ${toneDesc}
Length: ${lengthDesc} per lens

Technical update:
"""
${text}
"""

Respond with valid JSON in this exact format:
{"translations": [{"lens": "<ops|acctg|sales>", "content": "<translation text>"}]}

Only include translations for the requested lenses. Order them as listed above.`;
}

async function translate(
  request: HttpRequest,
  _context: InvocationContext,
): Promise<HttpResponseInit> {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;

  if (!endpoint || !apiKey || !deployment) {
    return {
      status: 502,
      jsonBody: { error: 'Translation service is not configured.' },
    };
  }

  let body: { text?: string; lenses?: string[]; tone?: string; length?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return {
      status: 400,
      jsonBody: { error: 'Invalid JSON in request body.' },
    };
  }

  const { text, lenses, tone, length } = body;

  // Validation
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return {
      status: 400,
      jsonBody: { error: 'Text is required.' },
    };
  }

  if (getWordCount(text) > MAX_WORDS) {
    return {
      status: 400,
      jsonBody: { error: `Text exceeds the ${MAX_WORDS}-word limit.` },
    };
  }

  if (
    !Array.isArray(lenses) ||
    lenses.length === 0 ||
    !lenses.every((l) => (ALLOWED_LENSES as readonly string[]).includes(l))
  ) {
    return {
      status: 400,
      jsonBody: { error: 'At least one valid lens is required (ops, acctg, sales).' },
    };
  }

  if (!tone || !(ALLOWED_TONES as readonly string[]).includes(tone)) {
    return {
      status: 400,
      jsonBody: { error: 'Tone must be one of: formal, conversational, executive.' },
    };
  }

  if (!length || !(ALLOWED_LENGTHS as readonly string[]).includes(length)) {
    return {
      status: 400,
      jsonBody: { error: 'Length must be one of: brief, standard.' },
    };
  }

  try {
    const client = new OpenAIClient(endpoint, new AzureKeyCredential(apiKey));
    const userPrompt = buildUserPrompt(text, lenses, tone, length);

    const response = await client.getChatCompletions(deployment, [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ]);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        status: 502,
        jsonBody: { error: 'Translation service returned an empty response.' },
      };
    }

    // Parse the JSON response from the model
    const parsed = JSON.parse(content);
    return {
      status: 200,
      jsonBody: parsed,
    };
  } catch (err) {
    const message = err instanceof SyntaxError
      ? 'Translation service returned an unexpected format. Please try again.'
      : 'Translation service is temporarily unavailable. Please try again.';
    return {
      status: 502,
      jsonBody: { error: message },
    };
  }
}

app.http('translate', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'translate',
  handler: translate,
});
