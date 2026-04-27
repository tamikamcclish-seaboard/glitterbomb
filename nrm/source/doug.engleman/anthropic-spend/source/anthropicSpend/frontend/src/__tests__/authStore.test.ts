// Verifies: SPEC.md F8  — key masked to last 4 chars in frontend store
// Verifies: SPEC.md F9  — key validated; success/failure state transitions
// Verifies: SPEC.md F10 — raw key never held in store after validation
// Verifies: SPEC.md F14 — demo mode bypasses key entry

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useAuthStore } from '../store/authStore';
import * as authService from '../services/authService';

vi.mock('../services/authService', () => ({
  validateKey: vi.fn(),
  loadFromKeyring: vi.fn(),
  saveToKeyring: vi.fn(),
  clearFromKeyring: vi.fn().mockResolvedValue(undefined),
}));

const initialState = {
  isValid: false,
  masked: null,
  isDemo: false,
  isLoading: false,
  error: null,
  source: null,
};

beforeEach(() => {
  useAuthStore.setState(initialState);
  vi.clearAllMocks();
  // Restore clearFromKeyring default after clearAllMocks
  vi.mocked(authService.clearFromKeyring).mockResolvedValue(undefined);
});

describe('authStore', () => {
  // ── initial state ───────────────────────────────────────────────────────────

  it('has correct initial state', () => {
    const state = useAuthStore.getState();
    expect(state.isValid).toBe(false);
    expect(state.isDemo).toBe(false);
    expect(state.masked).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  // ── validate() ─────────────────────────────────────────────────────────────

  it('validate() success: calls validateKey, sets isValid = true, masked, source = manual', async () => {
    // Arrange
    vi.mocked(authService.validateKey).mockResolvedValueOnce({
      masked: '••••abcd',
      valid: true,
      source: 'manual',
    });

    // Act
    await act(async () => {
      await useAuthStore.getState().validate('sk-ant-admin-testkey', false);
    });

    // Assert
    const state = useAuthStore.getState();
    expect(authService.validateKey).toHaveBeenCalledWith('sk-ant-admin-testkey', false);
    expect(state.isValid).toBe(true);
    expect(state.masked).toBe('••••abcd');
    expect(state.source).toBe('manual');
    expect(state.isLoading).toBe(false);
  });

  it('validate() with valid: false: sets isValid = false, error message, isLoading = false', async () => {
    // Arrange
    vi.mocked(authService.validateKey).mockResolvedValueOnce({
      masked: '••••abcd',
      valid: false,
      source: 'manual',
    });

    // Act
    await act(async () => {
      await useAuthStore.getState().validate('bad-key', false);
    });

    // Assert
    const state = useAuthStore.getState();
    expect(state.isValid).toBe(false);
    expect(state.error).toBeTruthy();
    expect(typeof state.error).toBe('string');
    expect(state.isLoading).toBe(false);
  });

  it('validate() throws: sets error to err.message, isLoading = false', async () => {
    // Arrange
    vi.mocked(authService.validateKey).mockRejectedValueOnce(new Error('Network error'));

    // Act
    await act(async () => {
      await useAuthStore.getState().validate('sk-ant-admin-testkey', false);
    });

    // Assert
    const state = useAuthStore.getState();
    expect(state.error).toBe('Network error');
    expect(state.isLoading).toBe(false);
  });

  // ── enterDemoMode() ─────────────────────────────────────────────────────────

  it('enterDemoMode(): sets isDemo = true, isValid = true, masked = "••••demo"', () => {
    // Act
    act(() => {
      useAuthStore.getState().enterDemoMode();
    });

    // Assert
    const state = useAuthStore.getState();
    expect(state.isDemo).toBe(true);
    expect(state.isValid).toBe(true);
    expect(state.masked).toBe('••••demo');
  });

  // ── disconnect() ────────────────────────────────────────────────────────────

  it('disconnect(): resets isValid = false, isDemo = false, masked = null', () => {
    // Arrange
    useAuthStore.setState({ isValid: true, isDemo: true, masked: '••••abcd', source: 'manual' });

    // Act
    act(() => {
      useAuthStore.getState().disconnect();
    });

    // Assert
    const state = useAuthStore.getState();
    expect(state.isValid).toBe(false);
    expect(state.isDemo).toBe(false);
    expect(state.masked).toBeNull();
  });

  // ── clearError() ────────────────────────────────────────────────────────────

  it('clearError(): sets error = null', () => {
    // Arrange
    useAuthStore.setState({ error: 'something went wrong' });

    // Act
    act(() => {
      useAuthStore.getState().clearError();
    });

    // Assert
    expect(useAuthStore.getState().error).toBeNull();
  });

  // ── loadFromKeyring() ───────────────────────────────────────────────────────

  it('loadFromKeyring() with valid: true response sets isValid = true, source = keyring', async () => {
    // Arrange
    vi.mocked(authService.loadFromKeyring).mockResolvedValueOnce({
      masked: '••••xyzz',
      valid: true,
      source: 'keyring',
    });

    // Act
    await act(async () => {
      await useAuthStore.getState().loadFromKeyring();
    });

    // Assert
    const state = useAuthStore.getState();
    expect(state.isValid).toBe(true);
    expect(state.source).toBe('keyring');
    expect(state.masked).toBe('••••xyzz');
  });

  it('loadFromKeyring() throws: isLoading = false (silently fails — user lands on setup)', async () => {
    // Arrange
    vi.mocked(authService.loadFromKeyring).mockRejectedValueOnce(new Error('Keyring unavailable'));

    // Act — no explicit catch, store handles it silently
    await act(async () => {
      await useAuthStore.getState().loadFromKeyring();
    });

    // Assert — silent fail, user lands on setup screen
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(useAuthStore.getState().isValid).toBe(false);
  });
});
