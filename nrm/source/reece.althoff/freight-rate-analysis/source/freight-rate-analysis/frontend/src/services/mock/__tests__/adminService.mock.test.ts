import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { IAdminService } from '../adminService.mock'

// Re-import the module before each test so module-level state is reset
let adminService: IAdminService

beforeEach(async () => {
  vi.resetModules()
  const mod = await import('../adminService.mock')
  adminService = mod.adminService
})

// ── ModelSettings ─────────────────────────────────────────────────────────────

describe('getModelSettings', () => {
  it('returns settings with laneDataWindowMonths equal to 12', async () => {
    const settings = await adminService.getModelSettings()
    expect(settings.laneDataWindowMonths).toBe(12)
  })
})

describe('saveModelSettings', () => {
  it('persists the updated value on the next getModelSettings call', async () => {
    const original = await adminService.getModelSettings()
    await adminService.saveModelSettings({ ...original, laneDataWindowMonths: 24 })
    const updated = await adminService.getModelSettings()
    expect(updated.laneDataWindowMonths).toBe(24)
  })

  it('in-memory state persists across multiple getModelSettings calls after save', async () => {
    const original = await adminService.getModelSettings()
    await adminService.saveModelSettings({ ...original, minimumLoadCount: 7 })
    const first = await adminService.getModelSettings()
    const second = await adminService.getModelSettings()
    expect(first.minimumLoadCount).toBe(7)
    expect(second.minimumLoadCount).toBe(7)
  })
})

// ── ModelRuns ─────────────────────────────────────────────────────────────────

describe('getModelRuns', () => {
  it('returns at least 2 runs', async () => {
    const runs = await adminService.getModelRuns()
    expect(runs.length).toBeGreaterThanOrEqual(2)
  })

  it('includes at least one Complete run with a downloadToken', async () => {
    const runs = await adminService.getModelRuns()
    const completeRun = runs.find((r) => r.status === 'Complete')
    expect(completeRun).toBeDefined()
    expect(completeRun?.downloadToken).toBeTruthy()
  })

  it('includes at least one Failed run', async () => {
    const runs = await adminService.getModelRuns()
    const failedRun = runs.find((r) => r.status === 'Failed')
    expect(failedRun).toBeDefined()
  })
})

describe('triggerModelRun', () => {
  it('returns an object with a runId string property', async () => {
    const result = await adminService.triggerModelRun()
    expect(result).toHaveProperty('runId')
    expect(typeof result.runId).toBe('string')
  })

  it('after triggering, getModelRuns returns one more run than before', async () => {
    const before = await adminService.getModelRuns()
    await adminService.triggerModelRun()
    const after = await adminService.getModelRuns()
    expect(after.length).toBe(before.length + 1)
  })
})

// ── Schedule ──────────────────────────────────────────────────────────────────

describe('getSchedule', () => {
  it('returns an object with autoRunEnabled (boolean) and scheduleExpression (string)', async () => {
    const schedule = await adminService.getSchedule()
    expect(typeof schedule.autoRunEnabled).toBe('boolean')
    expect(typeof schedule.scheduleExpression).toBe('string')
  })
})

describe('saveSchedule', () => {
  it('persists the toggled autoRunEnabled on the next getSchedule call', async () => {
    const original = await adminService.getSchedule()
    await adminService.saveSchedule({ ...original, autoRunEnabled: !original.autoRunEnabled })
    const updated = await adminService.getSchedule()
    expect(updated.autoRunEnabled).toBe(!original.autoRunEnabled)
  })
})

// ── Users ─────────────────────────────────────────────────────────────────────

describe('getUsers', () => {
  it('returns at least 3 users', async () => {
    const users = await adminService.getUsers()
    expect(users.length).toBeGreaterThanOrEqual(3)
  })

  it('every user has userId, displayName, and email', async () => {
    const users = await adminService.getUsers()
    for (const user of users) {
      expect(user.userId).toBeTruthy()
      expect(user.displayName).toBeTruthy()
      expect(user.email).toBeTruthy()
    }
  })
})

describe('searchUsers', () => {
  it("returns a user with 'Alice' in displayName when searching 'Alice'", async () => {
    const results = await adminService.searchUsers('Alice')
    expect(results.length).toBeGreaterThan(0)
    const alice = results.find((u) => u.displayName.toLowerCase().includes('alice'))
    expect(alice).toBeDefined()
  })

  it('returns empty array when query is empty string', async () => {
    const results = await adminService.searchUsers('')
    expect(results).toEqual([])
  })
})

describe('addUser', () => {
  it("adding 'user-004' causes that user to appear in subsequent getUsers", async () => {
    await adminService.addUser('user-004')
    const users = await adminService.getUsers()
    const added = users.find((u) => u.userId === 'user-004')
    expect(added).toBeDefined()
  })
})

describe('removeUser', () => {
  it("throws when attempting to remove self (user-001)", async () => {
    await expect(adminService.removeUser('user-001')).rejects.toThrow()
  })
})
