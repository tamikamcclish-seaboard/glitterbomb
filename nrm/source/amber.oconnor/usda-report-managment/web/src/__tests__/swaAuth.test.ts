import { describe, it, expect, afterEach, vi } from 'vitest'
import { getSwaUser, toCurrentUser } from '../auth/swaAuth'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('getSwaUser', () => {
  it('getSwaUser_authenticated_returnsCurrentUser', async () => {
    const principal = {
      userId: 'u1',
      userDetails: 'test@example.com',
      userRoles: ['authenticated'],
      claims: [{ typ: 'name', val: 'Jane Doe' }],
      identityProvider: 'aad'
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ clientPrincipal: principal })
      })
    )

    const result = await getSwaUser()

    expect(result).not.toBeNull()
    expect(result?.email).toBe('test@example.com')
    expect(result?.displayName).toBe('Jane Doe')
    expect(result?.initials).toBe('JD')
  })

  it('getSwaUser_unauthenticated_returnsNull', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ clientPrincipal: null })
      })
    )

    const result = await getSwaUser()

    expect(result).toBeNull()
  })

  it('getSwaUser_fetchFails_returnsNull', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')))

    const result = await getSwaUser()

    expect(result).toBeNull()
  })
})

describe('toCurrentUser', () => {
  it('toCurrentUser_noNameClaim_derivesInitialsFromEmail', () => {
    const principal = {
      userId: 'u2',
      userDetails: 'jdoe@seaboardfoods.com',
      userRoles: ['authenticated'],
      claims: [],
      identityProvider: 'aad'
    }

    const result = toCurrentUser(principal)

    expect(result?.displayName).toBe('jdoe')
    expect(result?.initials).toBe('JD')
  })

  it('toCurrentUser_singleWordDisplayName_initials2Chars', () => {
    const principal = {
      userId: 'u3',
      userDetails: 'alice@example.com',
      userRoles: ['authenticated'],
      claims: [{ typ: 'name', val: 'Alice' }],
      identityProvider: 'aad'
    }

    const result = toCurrentUser(principal)

    expect(result?.initials).toBe('AL')
  })
})
