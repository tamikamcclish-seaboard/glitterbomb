// Verifies: SPEC.md F8 — key masked to last 4 chars
// Verifies: SPEC.md F9 — key validated against Anthropic API; success/failure message shown
// Verifies: SPEC.md F10 — raw key NEVER appears in logs or error messages

import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { AuthService } from '../services/AuthService.js';
import { AnthropicApiError } from '../types/index.js';

vi.mock('axios');

const TEST_KEY = 'sk-ant-admin-test-key-xxxxxxxxxxxx';

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    AuthService.clearKey();
  });

  // ── validate() ─────────────────────────────────────────────────────────────

  describe('validate()', () => {
    it('returns { masked, valid: true } and stores key on 200 response', async () => {
      // Arrange
      vi.mocked(axios.get).mockResolvedValueOnce({ status: 200, data: { id: 'org_test' } });
      // Act
      const result = await AuthService.validate(TEST_KEY);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.masked).toBe('••••xxxx');
      expect(AuthService.hasKey()).toBe(true);
    });

    it('returns { masked, valid: false } on 401 and does NOT store key', async () => {
      // Arrange — axios throws for non-2xx responses
      const axiosError = Object.assign(new Error('Unauthorized'), {
        response: { status: 401 },
      });
      vi.mocked(axios.get).mockRejectedValueOnce(axiosError);
      // Act
      const result = await AuthService.validate(TEST_KEY);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.masked).toBe('••••xxxx');
      expect(AuthService.hasKey()).toBe(false);
    });

    it('throws AnthropicApiError on network error', async () => {
      // Arrange
      vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network Error'));
      // Act & Assert
      await expect(AuthService.validate(TEST_KEY)).rejects.toBeInstanceOf(AnthropicApiError);
    });

    it('thrown error message does not contain the raw key', async () => {
      // Arrange — simulate an error whose message contains the key
      vi.mocked(axios.get).mockRejectedValueOnce(
        new Error(`Connection refused for key ${TEST_KEY}`),
      );
      // Act
      let caught: unknown;
      try {
        await AuthService.validate(TEST_KEY);
      } catch (err) {
        caught = err;
      }
      // Assert — sanitize() should have redacted the key from the error message
      expect(caught).toBeInstanceOf(AnthropicApiError);
      expect((caught as Error).message).not.toContain(TEST_KEY);
    });
  });

  // ── getMasked() ─────────────────────────────────────────────────────────────

  describe('getMasked()', () => {
    it('returns null when no key set', () => {
      expect(AuthService.getMasked()).toBeNull();
    });

    it('returns masked string after successful validate', async () => {
      // Arrange
      vi.mocked(axios.get).mockResolvedValueOnce({ status: 200, data: {} });
      await AuthService.validate(TEST_KEY);
      // Act & Assert
      expect(AuthService.getMasked()).toBe('••••xxxx');
    });
  });

  // ── hasKey() ────────────────────────────────────────────────────────────────

  describe('hasKey()', () => {
    it('returns false before validate', () => {
      expect(AuthService.hasKey()).toBe(false);
    });

    it('returns true after successful validate', async () => {
      // Arrange
      vi.mocked(axios.get).mockResolvedValueOnce({ status: 200, data: {} });
      await AuthService.validate(TEST_KEY);
      // Assert
      expect(AuthService.hasKey()).toBe(true);
    });
  });

  // ── clearKey() ──────────────────────────────────────────────────────────────

  describe('clearKey()', () => {
    it('resets hasKey() to false', async () => {
      // Arrange
      vi.mocked(axios.get).mockResolvedValueOnce({ status: 200, data: {} });
      await AuthService.validate(TEST_KEY);
      expect(AuthService.hasKey()).toBe(true);
      // Act
      AuthService.clearKey();
      // Assert
      expect(AuthService.hasKey()).toBe(false);
    });
  });
});
