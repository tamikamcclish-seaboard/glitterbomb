// Phase 2: replace with api/adminService.ts
import type { ModelSettings, ModelRunRecord, AppUser, ScheduleConfig } from '../../types/admin'

export interface IAdminService {
  getModelSettings(): Promise<ModelSettings>
  saveModelSettings(settings: ModelSettings): Promise<void>
  getModelRuns(): Promise<ModelRunRecord[]>
  triggerModelRun(): Promise<{ runId: string }>
  getSchedule(): Promise<ScheduleConfig>
  saveSchedule(config: ScheduleConfig): Promise<void>
  getUsers(): Promise<AppUser[]>
  searchUsers(query: string): Promise<AppUser[]>
  addUser(userId: string): Promise<AppUser>
  removeUser(userId: string): Promise<void>
}

// ── Default settings ──────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: ModelSettings = {
  laneDataWindowMonths: 12,
  minimumLoadCount: 3,
  minWeightLbs: 10000,
  stdDevLimitLaneHistory: 2.0,
  marketAdjustmentFactor: 0.0,
  customerDataWindowMonths: 24,
  stdDevLimitCustomerHistory: 2.0,
  fullTlWeightMinLbs: 45000,
  dieselSurchargeRpmThreshold: 3.2,
  fscRatePerMile: 0.1,
  autoRunEnabled: false,
  scheduleExpression: '0 2 * * 1',
}

// ── In-memory state ───────────────────────────────────────────────────────────

let _settings: ModelSettings = { ...DEFAULT_SETTINGS }

let _runs: ModelRunRecord[] = [
  {
    runId: 'run-001',
    runDate: '2026-04-10T02:00:00Z',
    triggeredBy: 'Scheduled',
    status: 'Complete',
    durationSeconds: 142,
    customerCount: 9,
    downloadToken: 'token-001',
  },
  {
    runId: 'run-002',
    runDate: '2026-04-14T14:32:11Z',
    triggeredBy: 'Manual',
    status: 'Complete',
    durationSeconds: 138,
    customerCount: 9,
    downloadToken: 'token-002',
  },
  {
    runId: 'run-003',
    runDate: '2026-04-15T08:15:00Z',
    triggeredBy: 'Manual',
    status: 'Failed',
    durationSeconds: 12,
    customerCount: 0,
  },
]

let _schedule: ScheduleConfig = {
  autoRunEnabled: false,
  scheduleExpression: '0 2 * * 1',
}

let _users: AppUser[] = [
  { userId: 'user-001', displayName: 'Reece Althoff', email: 'reece.althoff@seaboardfoods.com', isAdmin: true },
  { userId: 'user-002', displayName: 'Jane Smith', email: 'jane.smith@seaboardfoods.com', isAdmin: true },
  { userId: 'user-003', displayName: 'Bob Johnson', email: 'bob.johnson@seaboardfoods.com', isAdmin: false },
]

// ── Search pool (includes current users + additional candidates) ───────────────

const SEARCH_POOL: AppUser[] = [
  { userId: 'user-001', displayName: 'Reece Althoff', email: 'reece.althoff@seaboardfoods.com', isAdmin: true },
  { userId: 'user-002', displayName: 'Jane Smith', email: 'jane.smith@seaboardfoods.com', isAdmin: true },
  { userId: 'user-003', displayName: 'Bob Johnson', email: 'bob.johnson@seaboardfoods.com', isAdmin: false },
  { userId: 'user-004', displayName: 'Alice Brown', email: 'alice.brown@seaboardfoods.com', isAdmin: false },
  { userId: 'user-005', displayName: 'Carlos Diaz', email: 'carlos.diaz@seaboardfoods.com', isAdmin: false },
  { userId: 'user-006', displayName: 'Diana Prince', email: 'diana.prince@seaboardfoods.com', isAdmin: false },
]

const SELF_USER_ID = 'user-001'

// ── Service implementation ────────────────────────────────────────────────────

export const adminService: IAdminService = {
  async getModelSettings(): Promise<ModelSettings> {
    return { ..._settings }
  },

  async saveModelSettings(settings: ModelSettings): Promise<void> {
    _settings = { ...settings }
  },

  async getModelRuns(): Promise<ModelRunRecord[]> {
    return [..._runs]
  },

  async triggerModelRun(): Promise<{ runId: string }> {
    const runId = `run-${String(_runs.length + 1).padStart(3, '0')}`
    const newRun: ModelRunRecord = {
      runId,
      runDate: new Date().toISOString(),
      triggeredBy: 'Manual',
      status: 'Complete',
      durationSeconds: Math.floor(Math.random() * 20) + 5,
      customerCount: 9,
      downloadToken: `token-${runId}`,
    }
    _runs = [..._runs, newRun]
    return { runId }
  },

  async getSchedule(): Promise<ScheduleConfig> {
    return { ..._schedule }
  },

  async saveSchedule(config: ScheduleConfig): Promise<void> {
    _schedule = { ...config }
  },

  async getUsers(): Promise<AppUser[]> {
    return [..._users]
  },

  async searchUsers(query: string): Promise<AppUser[]> {
    if (!query) return []
    const q = query.toLowerCase()
    const currentIds = new Set(_users.map((u) => u.userId))
    return SEARCH_POOL.filter(
      (u) =>
        !currentIds.has(u.userId) &&
        (u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
    )
  },

  async addUser(userId: string): Promise<AppUser> {
    const found = SEARCH_POOL.find((u) => u.userId === userId)
    if (!found) throw new Error(`User ${userId} not found in directory`)
    _users = [..._users, found]
    return { ...found }
  },

  async removeUser(userId: string): Promise<void> {
    if (userId === SELF_USER_ID) throw new Error('Cannot remove yourself')
    const target = _users.find((u) => u.userId === userId)
    if (!target) throw new Error(`User ${userId} not found`)
    const remainingAdmins = _users.filter((u) => u.isAdmin && u.userId !== userId)
    if (target.isAdmin && remainingAdmins.length === 0) {
      throw new Error('Cannot remove the last admin user')
    }
    _users = _users.filter((u) => u.userId !== userId)
  },
}
