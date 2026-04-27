import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getSwaUser, logout } from './swaAuth'

describe('getSwaUser() — mock services enabled', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCK_SERVICES', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns a non-null user', async () => {
    const user = await getSwaUser()
    expect(user).not.toBeNull()
  })

  it('returned user has userRoles containing "admin" and "authenticated"', async () => {
    const user = await getSwaUser()
    expect(user?.userRoles).toContain('admin')
    expect(user?.userRoles).toContain('authenticated')
  })

  it('returned user has userDetails as a non-empty string', async () => {
    const user = await getSwaUser()
    expect(typeof user?.userDetails).toBe('string')
    expect((user?.userDetails ?? '').length).toBeGreaterThan(0)
  })
})

describe('logout', () => {
  it('exists and is a function', () => {
    expect(typeof logout).toBe('function')
  })
})
