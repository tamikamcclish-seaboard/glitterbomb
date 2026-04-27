import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useContext } from 'react';
import { UserProvider, UserContext } from '../UserProvider';
import type { ReactNode } from 'react';

function wrapper({ children }: { children: ReactNode }) {
  return <UserProvider>{children}</UserProvider>;
}

describe('UserProvider', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('should provide authenticated user when /.auth/me returns a client principal', async () => {
    // Arrange
    const mockPrincipal = {
      identityProvider: 'aad',
      userId: 'abc-123',
      userDetails: 'stace@seaboardfoods.com',
      userRoles: ['authenticated', 'admin'],
    };
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ clientPrincipal: mockPrincipal }),
    });

    // Act
    const { result } = renderHook(() => useContext(UserContext), { wrapper });

    // Assert — wait for loading to finish
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(mockPrincipal);
  });

  it('should be unauthenticated when /.auth/me returns null client principal', async () => {
    // Arrange
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ clientPrincipal: null }),
    });

    // Act
    const { result } = renderHook(() => useContext(UserContext), { wrapper });

    // Assert
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('should show loading state initially while fetch is pending', () => {
    // Arrange — fetch that never resolves
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(() => {}));

    // Act
    const { result } = renderHook(() => useContext(UserContext), { wrapper });

    // Assert
    expect(result.current.loading).toBe(true);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('should be unauthenticated when fetch fails', async () => {
    // Arrange
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    // Act
    const { result } = renderHook(() => useContext(UserContext), { wrapper });

    // Assert
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });
});
