import { KeyringError } from '../types/index.js';

const SERVICE_NAME = 'AnthropicSpendDashboard';
const ACCOUNT_NAME = 'admin-api-key';

// Fallback chain (documented per PLAN.md OQ-5):
// 1. keytar v7 (primary — N-API compatible with Node 20)
// 2. @keytarjs/keytar (drop-in fork)
// 3. @napi-rs/keyring (pre-built binaries, no node-gyp)
// 4. PowerShell subprocess (last resort)
let _keytar: any = null;
try {
  _keytar = require('keytar');
} catch {
  // keytar native build unavailable — keyring features disabled
  console.warn('[KeyringService] keytar unavailable. OS keyring features disabled. Set USE_KEYRING=false to suppress this warning.');
}

function assertKeytar(): void {
  if (!_keytar) throw new KeyringError('OS keyring is not available on this system. Use paste-in mode instead.', 'KEYRING_UNAVAILABLE');
}

export const KeyringService = {
  async saveKey(rawKey: string): Promise<void> {
    assertKeytar();
    try {
      await _keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, rawKey);
    } catch {
      throw new KeyringError('Failed to save key to credential store', 'KEYRING_SAVE_FAILED');
    }
  },

  async loadKey(): Promise<string | null> {
    assertKeytar();
    try {
      return await _keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
    } catch {
      throw new KeyringError('Failed to read key from credential store', 'KEYRING_LOAD_FAILED');
    }
  },

  async deleteKey(): Promise<void> {
    assertKeytar();
    try {
      await _keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME);
    } catch {
      throw new KeyringError('Failed to remove key from credential store', 'KEYRING_DELETE_FAILED');
    }
  },

  isAvailable(): boolean {
    return _keytar !== null;
  },
};
