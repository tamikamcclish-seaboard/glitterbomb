/**
 * Azure OpenAI service — contract analysis via GPT-4o
 *
 * Uses Managed Identity (DefaultAzureCredential) so no API keys are needed.
 * In local dev, falls back to Azure CLI credentials.
 */

import { DefaultAzureCredential } from '@azure/identity';
import { config } from '../config.js';
import { ANALYSIS_SYSTEM_PROMPT, COMPARE_SYSTEM_PROMPT } from './prompts.js';

// Azure OpenAI REST endpoint (using identity-based auth)
const credential = new DefaultAzureCredential();

async function getAccessToken(): Promise<string> {
  const tokenResponse = await credential.getToken(
    'https://cognitiveservices.azure.com/.default'
  );
  return tokenResponse.token;
}

/**
 * Send contract text to Azure OpenAI for risk analysis.
 * Returns the raw parsed JSON from the model.
 */
export async function analyzeContract(content: string): Promise<any> {
  const token = await getAccessToken();
  const { endpoint, deployment, apiVersion } = config.openai;

  const url = `${endpoint}openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analyze the following contract:\n\n${content}`,
        },
      ],
      temperature: 0.1, // Low temperature for consistent, factual analysis
      max_tokens: 8000,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Azure OpenAI error ${response.status}: ${errorBody}`
    );
  }

  const result = await response.json() as any;
  const messageContent = result.choices?.[0]?.message?.content;

  if (!messageContent) {
    throw new Error('No content in OpenAI response');
  }

  return JSON.parse(messageContent);
}

/**
 * Compare two contract versions using GPT-4o.
 * Returns the raw parsed JSON diff from the model.
 */
export async function compareContracts(
  baseText: string,
  compareText: string,
  baseName: string,
  compareName: string
): Promise<any> {
  const token = await getAccessToken();
  const { endpoint, deployment, apiVersion } = config.openai;

  const url = `${endpoint}openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: COMPARE_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Compare these two contract versions.\n\n--- BASE VERSION (${baseName}) ---\n${baseText}\n\n--- COMPARE VERSION (${compareName}) ---\n${compareText}`,
        },
      ],
      temperature: 0.1,
      max_tokens: 8000,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Azure OpenAI error ${response.status}: ${errorBody}`
    );
  }

  const result = await response.json() as any;
  const messageContent = result.choices?.[0]?.message?.content;

  if (!messageContent) {
    throw new Error('No content in OpenAI response');
  }

  return JSON.parse(messageContent);
}
