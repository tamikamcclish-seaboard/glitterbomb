import express from 'express';

const PORT = 7071;

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const MODEL = 'gpt-4o';
const ENDPOINT = 'https://models.inference.ai.azure.com/chat/completions';

const ALLOWED_LENSES = ['ops', 'acctg', 'sales'];
const ALLOWED_TONES = ['formal', 'conversational', 'executive'];
const ALLOWED_LENGTHS = ['brief', 'standard'];
const MAX_WORDS = 3000;

const LENS_LABELS = {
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

function getWordCount(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function buildUserPrompt(text, lenses, tone, length) {
  const toneDesc =
    tone === 'formal'
      ? 'formal and professional'
      : tone === 'conversational'
        ? 'conversational and approachable'
        : 'executive summary — concise, high-level, decision-oriented';

  const lengthDesc = length === 'brief' ? '2-3 sentences' : 'one full paragraph';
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

const app = express();
app.use(express.json());

app.post('/api/translate', async (req, res) => {
  if (!GITHUB_TOKEN) {
    return res.status(502).json({ error: 'GITHUB_TOKEN not set. Run: set GITHUB_TOKEN=<your token>' });
  }

  const { text, lenses, tone, length } = req.body;

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ error: 'Text is required.' });
  }
  if (getWordCount(text) > MAX_WORDS) {
    return res.status(400).json({ error: `Text exceeds the ${MAX_WORDS}-word limit.` });
  }
  if (!Array.isArray(lenses) || lenses.length === 0 || !lenses.every((l) => ALLOWED_LENSES.includes(l))) {
    return res.status(400).json({ error: 'At least one valid lens is required.' });
  }
  if (!ALLOWED_TONES.includes(tone)) {
    return res.status(400).json({ error: 'Invalid tone.' });
  }
  if (!ALLOWED_LENGTHS.includes(length)) {
    return res.status(400).json({ error: 'Invalid length.' });
  }

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GITHUB_TOKEN}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(text, lenses, tone, length) },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('GitHub Models error:', response.status, err);
      return res.status(502).json({ error: 'Translation service returned an error. Please try again.' });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({ error: 'Translation service returned an empty response.' });
    }

    const parsed = JSON.parse(content);
    return res.json(parsed);
  } catch (err) {
    console.error('Translation error:', err);
    const message = err instanceof SyntaxError
      ? 'Translation service returned an unexpected format. Please try again.'
      : 'Translation service is temporarily unavailable. Please try again.';
    return res.status(502).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`Local API server running on http://localhost:${PORT}`);
  console.log(`Using GitHub Models (${MODEL}) at ${ENDPOINT}`);
});
