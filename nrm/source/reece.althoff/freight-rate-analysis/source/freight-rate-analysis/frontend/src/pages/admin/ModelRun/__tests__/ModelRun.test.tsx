// Task 53 — Model Run Page unit tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { act } from 'react'
import ModelRunPage from '../index'
import { adminService } from '../../../../services'
import { UserProvider } from '../../../../auth/UserProvider'
import type { ModelRunRecord, ScheduleConfig } from '../../../../types/admin'

// ── Mock swaAuth so UserProvider resolves an admin user ──────────────────────
vi.mock('../../../../auth/swaAuth', () => ({
  getSwaUser: vi.fn().mockResolvedValue({
    userId: 'mock-user-id',
    userDetails: 'reece.althoff@seaboardfoods.com',
    userRoles: ['authenticated', 'admin'],
    identityProvider: 'aad',
  }),
  logout: vi.fn(),
}))

// ── Mock services ────────────────────────────────────────────────────────────
vi.mock('../../../../services', () => ({
  adminService: {
    getModelRuns: vi.fn(),
    getSchedule: vi.fn(),
    triggerModelRun: vi.fn(),
    saveSchedule: vi.fn(),
  },
}))

// ── Mock data ────────────────────────────────────────────────────────────────
const mockRuns: ModelRunRecord[] = [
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
    status: 'Failed',
    durationSeconds: 12,
    customerCount: 0,
  },
]

const mockSchedule: ScheduleConfig = {
  autoRunEnabled: false,
  scheduleExpression: '0 2 * * 1',
}

// ── Helper ───────────────────────────────────────────────────────────────────
async function renderPage() {
  vi.mocked(adminService.getModelRuns).mockResolvedValue([...mockRuns])
  vi.mocked(adminService.getSchedule).mockResolvedValue(mockSchedule)
  vi.mocked(adminService.triggerModelRun).mockResolvedValue({ runId: 'run-triggered' })
  vi.mocked(adminService.saveSchedule).mockResolvedValue(undefined)

  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <UserProvider>
        <ModelRunPage />
      </UserProvider>
    )
  })
  return result
}

// ── Tests ────────────────────────────────────────────────────────────────────
describe('ModelRun page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Renders heading
  it('renders "Model Run" heading', async () => {
    await renderPage()
    expect(screen.getByRole('heading', { name: /model run/i, level: 1 })).toBeInTheDocument()
  })

  // 2. Run history table shows at least one row
  it('shows run history rows after loading', async () => {
    await renderPage()
    await waitFor(() => {
      // Each run row renders the triggeredBy value
      expect(screen.getByText('Scheduled')).toBeInTheDocument()
    })
  })

  // 3. Status badge for Complete has success styling class
  it('renders Complete status badge with success class', async () => {
    await renderPage()
    await waitFor(() => {
      const completeBadges = screen.getAllByText('Complete')
      // At least one Complete badge should exist
      expect(completeBadges.length).toBeGreaterThan(0)
      // The first one should carry the Complete badge class
      expect(completeBadges[0].className).toMatch(/badgeComplete|complete/i)
    })
  })

  // 4. Status badge for Failed has error styling class
  it('renders Failed status badge with error class', async () => {
    await renderPage()
    await waitFor(() => {
      // Multiple Failed badges may appear (table row + last-run info strip)
      const failedBadges = screen.getAllByText('Failed')
      expect(failedBadges.length).toBeGreaterThan(0)
      expect(failedBadges[0].className).toMatch(/badgeFailed|failed/i)
    })
  })

  // 5. "Run Model Now" button is present
  it('renders "Run Model Now" button', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /run model now/i })).toBeInTheDocument()
    })
  })

  // 6. Clicking "Run Model Now" calls triggerModelRun once
  it('calls adminService.triggerModelRun once when "Run Model Now" is clicked', async () => {
    await renderPage()
    await waitFor(() => screen.getByRole('button', { name: /run model now/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /run model now/i }))
    })

    await waitFor(() => {
      expect(vi.mocked(adminService.triggerModelRun)).toHaveBeenCalledTimes(1)
    })
  })
})
