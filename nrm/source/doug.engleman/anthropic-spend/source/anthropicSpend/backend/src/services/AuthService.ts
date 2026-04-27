import axios from 'axios';
import { AuthError, AnthropicApiError } from '../types/index.js';
import { sanitize } from '../middleware/sanitize.js';

let _key: string | null = null;

export const AuthService = {
  async validate(rawKey: string): Promise<{ masked: string; valid: boolean }> {
    try {
      await axios.get('https://api.anthropic.com/v1/organizations', {
        headers: {
          'x-api-key': rawKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'billing-usage-2025-01-01',
        },
        timeout: 10000,
      });
      _key = rawKey;
      return { masked: '••••' + rawKey.slice(-4), valid: true };
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        return { masked: '••••' + rawKey.slice(-4), valid: false };
      }
      // Sanitize before throwing — never include rawKey in error message
      const safeMsg = sanitize(err.message ?? 'Unknown error');
      throw new AnthropicApiError(`Anthropic API error: ${safeMsg}`, 'ANTHROPIC_API_ERROR', err.response?.status);
    }
  },

  getKey(): string {
    if (!_key) throw new AuthError('No API key configured', 'NO_KEY');
    return _key;
  },

  getMasked(): string | null {
    if (!_key) return null;
    return '••••' + _key.slice(-4);
  },

  hasKey(): boolean {
    return _key !== null;
  },

  clearKey(): void {
    _key = null;
  },
};
