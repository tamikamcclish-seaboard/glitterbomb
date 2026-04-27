/**
 * Anthropic (Claude) service — direct API key auth for local/LAN testing
 *
 * Uses the official Anthropic SDK with a personal API key.
 * Same prompts, same output format — just Claude instead of GPT.
 *
 * Production: swap this for Azure OpenAI + DefaultAzureCredential
 * (see services/openai.azure.ts and ARCHITECTURE.md)
 */
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { COMPARE_SYSTEM_PROMPT, CLASSIFY_SYSTEM_PROMPT, buildAnalysisPrompt, getPlaybookForType, } from './prompts.js';
let client = null;
function getClient() {
    if (!client) {
        if (!config.anthropic.apiKey) {
            throw new Error('ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key.');
        }
        client = new Anthropic({ apiKey: config.anthropic.apiKey });
    }
    return client;
}
/**
 * Extract JSON from Claude's response, handling possible markdown fencing.
 */
function extractJson(text) {
    // Try direct parse first
    try {
        return JSON.parse(text);
    }
    catch {
        // Claude sometimes wraps JSON in ```json ... ``` blocks
        const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (match) {
            return JSON.parse(match[1].trim());
        }
        throw new Error(`Failed to parse JSON from Claude response: ${text.slice(0, 200)}...`);
    }
}
/**
 * Classify a document to determine its contract type.
 * Uses a lightweight call with just the first ~2000 chars to save tokens.
 * Returns the contract type label and whether it's a contract at all.
 */
export async function classifyDocument(content) {
    const anthropic = getClient();
    // Send only the first ~2000 chars for classification — cheap and fast
    const excerpt = content.slice(0, 2000);
    const response = await anthropic.messages.create({
        model: config.anthropic.model,
        max_tokens: 200,
        temperature: 0,
        system: CLASSIFY_SYSTEM_PROMPT,
        messages: [
            { role: 'user', content: `Classify this document:\n\n${excerpt}` },
        ],
    });
    const block = response.content[0];
    if (block.type !== 'text') {
        throw new Error('Unexpected response type from Claude during classification');
    }
    try {
        return extractJson(block.text);
    }
    catch {
        // If classification fails, default to general contract
        console.warn('  Classification parse failed, defaulting to general contract');
        return { isContract: true, contractType: 'general', confidence: 0.5, label: 'Unknown Contract' };
    }
}
/**
 * Send contract text to Claude for clause-by-clause risk analysis.
 *
 * Two-pass approach:
 *   1. Classify the document type (~200 tokens, fast)
 *   2. Load the matching playbook and run full analysis
 *
 * Returns parsed JSON matching the AnalysisResult shape.
 */
export async function analyzeContract(content) {
    const anthropic = getClient();
    // ── Pass 1: Classify ──────────────────────────────────────
    console.log('  Pass 1: Classifying document type...');
    const classification = await classifyDocument(content);
    console.log(`  Classified as: ${classification.label} (${classification.contractType}, confidence ${classification.confidence})`);
    // If not a contract, we still run the analysis prompt but it will
    // return the non-contract response shape
    if (!classification.isContract) {
        console.log('  Document is not a contract — will return non-contract result');
    }
    // ── Pass 2: Analyze with the right playbook ───────────────
    const playbook = getPlaybookForType(classification.contractType);
    console.log(`  Pass 2: Analyzing with playbook "${playbook.name}"...`);
    const systemPrompt = buildAnalysisPrompt(playbook.content, playbook.name);
    const response = await anthropic.messages.create({
        model: config.anthropic.model,
        max_tokens: 16000,
        temperature: 0.1,
        system: systemPrompt,
        messages: [
            { role: 'user', content: `Analyze the following contract:\n\n${content}` },
        ],
    });
    const block = response.content[0];
    if (block.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
    }
    const result = extractJson(block.text);
    // Attach classification metadata so the frontend can display it
    result.classification = classification;
    result.playbook = playbook.name;
    return result;
}
/**
 * Compare two contract versions using Claude.
 * Returns parsed JSON diff.
 */
export async function compareContracts(baseText, compareText, baseName, compareName) {
    const anthropic = getClient();
    const response = await anthropic.messages.create({
        model: config.anthropic.model,
        max_tokens: 8000,
        temperature: 0.1,
        system: COMPARE_SYSTEM_PROMPT,
        messages: [
            {
                role: 'user',
                content: `Compare these two contract versions.\n\n--- BASE VERSION (${baseName}) ---\n${baseText}\n\n--- COMPARE VERSION (${compareName}) ---\n${compareText}`,
            },
        ],
    });
    const block = response.content[0];
    if (block.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
    }
    return extractJson(block.text);
}
//# sourceMappingURL=anthropic.local.js.map