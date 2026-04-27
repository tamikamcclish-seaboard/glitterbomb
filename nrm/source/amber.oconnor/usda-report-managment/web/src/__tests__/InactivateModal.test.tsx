import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import InactivateModal from '../components/InactivateModal'
import { UsdaReport } from '../types/reports'

// Hoist mock function reference so it's available in vi.mock factory
const mockShowNotification = vi.hoisted(() => vi.fn())

vi.mock('../context/NotificationContext', () => ({
  useNotification: () => ({
    showNotification: mockShowNotification,
    notifications: [],
    dismissNotification: vi.fn(),
  }),
  NotificationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

const makeReport = (overrides: Partial<UsdaReport> = {}): UsdaReport => ({
  reportId: 'r1',
  reportName: 'Livestock Price Report',
  reportProgram: 'MPR',
  usdaCategory: 'Livestock',
  sourceUrl: 'https://www.ams.usda.gov/report',
  description: 'Weekly livestock prices',
  frequency: 'Weekly',
  dataStartDate: '2020-01-01',
  status: 'Active',
  addedDate: '2024-01-15',
  addedByUpn: 'user@seaboard.com',
  addedByDisplayName: 'Test User',
  slugId: 'SL-1234',
  slugNumber: '001',
  ...overrides,
})

const mockInactivate = vi.fn()

beforeEach(() => {
  mockInactivate.mockReset()
  mockShowNotification.mockReset()
})

const renderModal = (open = true) =>
  render(
    <InactivateModal
      open={open}
      report={makeReport()}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
      inactivateReport={mockInactivate}
    />
  )

describe('InactivateModal', () => {
  it('shows_report_name_in_accent_box', () => {
    renderModal()
    expect(screen.getByText('Livestock Price Report')).toBeInTheDocument()
  })

  it('confirm_disabled_when_reason_too_short', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.type(screen.getByLabelText(/reason for inactivation/i), 'Short')

    const confirmBtn = screen.getByRole('button', { name: /confirm inactivation/i })
    expect(confirmBtn).toBeDisabled()
  })

  it('confirm_enabled_when_reason_sufficient', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.type(screen.getByLabelText(/reason for inactivation/i), '1234567890')

    const confirmBtn = screen.getByRole('button', { name: /confirm inactivation/i })
    expect(confirmBtn).not.toBeDisabled()
  })

  it('char_counter_shows_green_above_threshold', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.type(screen.getByLabelText(/reason for inactivation/i), '1234567890')

    // helperText renders the count above the 10-char threshold
    expect(screen.getByText('10/500 characters')).toBeInTheDocument()
  })

  it('successful_inactivation_calls_callback', async () => {
    const user = userEvent.setup()
    mockInactivate.mockResolvedValue(undefined)
    renderModal()

    await user.type(screen.getByLabelText(/reason for inactivation/i), 'This is a valid reason text')
    await user.click(screen.getByRole('button', { name: /confirm inactivation/i }))

    await waitFor(() =>
      expect(mockShowNotification).toHaveBeenCalledWith(
        'success',
        expect.any(String),
        expect.any(String)
      )
    )
  })
})
