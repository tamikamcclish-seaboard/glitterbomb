// Verifies: SPEC.md F11 — key stored using OS credential store (keytar)
// Verifies: PLAN.md §2.2 — KeyringService wraps keytar with SERVICE_NAME / ACCOUNT_NAME constants

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { KeyringService } from '../services/KeyringService.js';
import { KeyringError } from '../types/index.js';

// keytar is a native module that loads successfully on Windows, so vi.mock() cannot intercept
// the module-level require('keytar') inside KeyringService. Instead, we use vi.spyOn on the
// same module.exports object that Node.js's require cache shares with _keytar.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const keytarModule = require('keytar') as {
  setPassword: (s: string, a: string, p: string) => Promise<void>;
  getPassword: (s: string, a: string) => Promise<string | null>;
  deletePassword: (s: string, a: string) => Promise<boolean>;
};

const TEST_KEY = 'sk-ant-admin-test-key-xxxxxxxxxxxx';
const SERVICE_NAME = 'AnthropicSpendDashboard';
const ACCOUNT_NAME = 'admin-api-key';

describe('KeyringService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ── saveKey() ───────────────────────────────────────────────────────────────

  describe('saveKey()', () => {
    it('calls keytar.setPassword with correct service, account, and key', async () => {
      // Arrange — spy on the shared module.exports object that _keytar also references
      const spy = vi.spyOn(keytarModule, 'setPassword').mockResolvedValue(undefined);
      // Act
      await KeyringService.saveKey(TEST_KEY);
      // Assert
      expect(spy).toHaveBeenCalledOnce();
      expect(spy).toHaveBeenCalledWith(SERVICE_NAME, ACCOUNT_NAME, TEST_KEY);
    });

    it('throws KeyringError with KEYRING_SAVE_FAILED when keytar throws', async () => {
      // Arrange
      vi.spyOn(keytarModule, 'setPassword').mockRejectedValue(new Error('OS credential store error'));
      // Act
      const err = await KeyringService.saveKey(TEST_KEY).catch((e) => e);
      // Assert
      expect(err).toBeInstanceOf(KeyringError);
      expect((err as KeyringError).code).toBe('KEYRING_SAVE_FAILED');
    });
  });

  // ── loadKey() ───────────────────────────────────────────────────────────────

  describe('loadKey()', () => {
    it('returns the value from keytar.getPassword', async () => {
      // Arrange
      const spy = vi.spyOn(keytarModule, 'getPassword').mockResolvedValue(TEST_KEY);
      // Act
      const result = await KeyringService.loadKey();
      // Assert
      expect(result).toBe(TEST_KEY);
      expect(spy).toHaveBeenCalledWith(SERVICE_NAME, ACCOUNT_NAME);
    });
  });

  // ── deleteKey() ─────────────────────────────────────────────────────────────

  describe('deleteKey()', () => {
    it('calls keytar.deletePassword with correct service and account', async () => {
      // Arrange
      const spy = vi.spyOn(keytarModule, 'deletePassword').mockResolvedValue(true);
      // Act
      await KeyringService.deleteKey();
      // Assert
      expect(spy).toHaveBeenCalledOnce();
      expect(spy).toHaveBeenCalledWith(SERVICE_NAME, ACCOUNT_NAME);
    });
  });

  // ── isAvailable() ───────────────────────────────────────────────────────────

  describe('isAvailable()', () => {
    it('returns true when keytar module loaded successfully', () => {
      // keytar is available on Windows — _keytar was set at module load, so isAvailable is true
      expect(KeyringService.isAvailable()).toBe(true);
    });
  });
});
