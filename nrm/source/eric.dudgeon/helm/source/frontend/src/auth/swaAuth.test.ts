import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSWAUser, getClaim, type SWAClientPrincipal } from './swaAuth';

beforeEach(() => {
  vi.mocked(global.fetch).mockReset();
});

describe('getSWAUser', () => {
  it('returns clientPrincipal when fetch succeeds', async () => {
    const mockPrincipal: SWAClientPrincipal = {
      identityProvider: 'aad',
      userId: 'abc123',
      userDetails: 'user@example.com',
      userRoles: ['authenticated'],
      claims: [{ typ: 'name', val: 'Test User' }],
    };

    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ clientPrincipal: mockPrincipal }),
    } as Response);

    const result = await getSWAUser();
    expect(result).toEqual(mockPrincipal);
    expect(global.fetch).toHaveBeenCalledWith('/.auth/me');
  });

  it('returns null when response is not ok', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: false,
    } as Response);

    const result = await getSWAUser();
    expect(result).toBeNull();
  });

  it('returns null when fetch throws', async () => {
    vi.mocked(global.fetch).mockRejectedValueOnce(new Error('Network error'));

    const result = await getSWAUser();
    expect(result).toBeNull();
  });
});

describe('getClaim', () => {
  const principal: SWAClientPrincipal = {
    identityProvider: 'aad',
    userId: 'abc123',
    userDetails: 'user@example.com',
    userRoles: ['authenticated'],
    claims: [
      { typ: 'name', val: 'Test User' },
      { typ: 'email', val: 'user@example.com' },
    ],
  };

  it('returns the claim value for a matching type', () => {
    expect(getClaim(principal, 'name')).toBe('Test User');
  });

  it('returns undefined for a missing claim type', () => {
    expect(getClaim(principal, 'nonexistent')).toBeUndefined();
  });
});
