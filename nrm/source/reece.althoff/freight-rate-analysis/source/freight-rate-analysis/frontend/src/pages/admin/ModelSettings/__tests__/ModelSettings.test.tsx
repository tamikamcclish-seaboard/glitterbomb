// Task 49 — Model Settings Page unit tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { act } from 'react'
import ModelSettingsPage from '../index'
import { adminService } from '../../../../services'
import { UserProvider } from '../../../../auth/UserProvider'
import type { ModelSettings } from '../../../../types/admin'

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
    getModelSettings: vi.fn(),
    saveModelSettings: vi.fn(),
  },
}))

// ── Mock data ────────────────────────────────────────────────────────────────
const mockSettings: ModelSettings = {
  laneDataWindowMonths: 12,
  minimumLoadCount: 3,
  minWeightLbs: 10000,
  stdDevLimitLaneHistory: 2.0,
  marketAdjustmentFactor: 0.0,
  customerDataWindowMonths: 24,
  stdDevLimitCustomerHistory: 2.0,
  fullTlWeightMinLbs: 45000,
  dieselSurchargeRpmThreshold: 3.20,
  fscRatePerMile: 0.10,
  autoRunEnabled: false,
  scheduleExpression: '0 2 * * 1',
}

// ── Helper ───────────────────────────────────────────────────────────────────
async function renderPage() {
  vi.mocked(adminService.getModelSettings).mockResolvedValue(mockSettings)
  vi.mocked(adminService.saveModelSettings).mockResolvedValue(undefined)

  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <UserProvider>
        <ModelSettingsPage />
      </UserProvider>
    )
  })
  return result
}

// ── Tests ────────────────────────────────────────────────────────────────────
describe('ModelSettings page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Renders heading
  it('renders "Model Settings" heading', async () => {
    await renderPage()
    expect(screen.getByRole('heading', { name: /model settings/i })).toBeInTheDocument()
  })

  // 2. Renders field labels
  it('renders "Lane Data Window" and "Minimum Load Count" labels', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByLabelText(/lane data window/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/minimum load count/i)).toBeInTheDocument()
    })
  })

  // 3. Inputs show loaded values
  it('shows laneDataWindowMonths value of 12 after loading', async () => {
    await renderPage()
    await waitFor(() => {
      const input = screen.getByLabelText(/lane data window/i) as HTMLInputElement
      expect(input.value).toBe('12')
    })
  })

  // 4. Save button present
  it('renders a Save Settings button', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save settings/i })).toBeInTheDocument()
    })
  })

  // 5. Clicking Save calls saveModelSettings once
  it('calls adminService.saveModelSettings once when Save is clicked', async () => {
    await renderPage()
    await waitFor(() => screen.getByRole('button', { name: /save settings/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }))
    })

    await waitFor(() => {
      expect(vi.mocked(adminService.saveModelSettings)).toHaveBeenCalledTimes(1)
      expect(vi.mocked(adminService.saveModelSettings)).toHaveBeenCalledWith(mockSettings)
    })
  })

  // 6. Toast/success message appears after save
  it('shows success toast after saving', async () => {
    await renderPage()
    await waitFor(() => screen.getByRole('button', { name: /save settings/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }))
    })

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/saved/i)
    })
  })
})
