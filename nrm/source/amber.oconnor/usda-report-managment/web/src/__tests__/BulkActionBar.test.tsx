import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BulkActionBar from '../components/BulkActionBar'
import { UsdaReport } from '../types/reports'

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
  reportName: 'Cattle Report',
  reportProgram: 'MPR',
  usdaCategory: 'Livestock',
  sourceUrl: 'https://www.ams.usda.gov',
  description: 'Weekly cattle prices',
  frequency: 'Weekly',
  dataStartDate: '2020-01-15',
  status: 'Active',
  addedDate: '2024-01-15',
  addedByUpn: 'user@seaboard.com',
  addedByDisplayName: 'Test User',
  slugId: 'SL-1234',
  slugNumber: '001',
  ...overrides,
})

const mockTrigger = vi.fn()
const mockDeactivate = vi.fn()
const mockClear = vi.fn()

beforeEach(() => {
  mockTrigger.mockReset()
  mockDeactivate.mockReset()
  mockClear.mockReset()
  mockShowNotification.mockReset()
})

const renderBar = (
  count = 1,
  overrides: Partial<React.ComponentProps<typeof BulkActionBar>> = {}
) => {
  const reports = Array.from({ length: count }, (_, i) =>
    makeReport({ reportId: `r${i + 1}`, reportName: `Report ${i + 1}`, slugId: `SL-${i + 1}` })
  )
  const selectedIds = new Set(reports.map(r => r.reportId))
  return render(
    <BulkActionBar
      selectedIds={selectedIds}
      reports={reports}
      onDeactivate={mockDeactivate}
      triggerReport={mockTrigger}
      onClear={mockClear}
      {...overrides}
    />
  )
}

describe('BulkActionBar', () => {
  it('hidden_when_no_selection', () => {
    render(
      <BulkActionBar
        selectedIds={new Set<string>()}
        reports={[]}
        triggerReport={mockTrigger}
        onClear={mockClear}
      />
    )
    expect(screen.queryByText(/selected/i)).toBeNull()
  })

  it('shows_count_label_singular', () => {
    renderBar(1)
    expect(screen.getByText(/1 report selected/i)).toBeInTheDocument()
  })

  it('shows_count_label_plural', () => {
    renderBar(3)
    expect(screen.getByText(/3 reports selected/i)).toBeInTheDocument()
  })

  it('deactivate_single_calls_onDeactivate', async () => {
    const user = userEvent.setup()
    const reports = [makeReport({ reportId: 'r1', reportName: 'Report 1', slugId: 'SL-1' })]
    render(
      <BulkActionBar
        selectedIds={new Set(['r1'])}
        reports={reports}
        onDeactivate={mockDeactivate}
        triggerReport={mockTrigger}
        onClear={mockClear}
      />
    )
    await user.click(screen.getByRole('button', { name: /deactivate selected/i }))
    expect(mockDeactivate).toHaveBeenCalledWith(reports[0])
  })

  it('deactivate_multiple_shows_warning_not_modal', async () => {
    const user = userEvent.setup()
    renderBar(2)
    await user.click(screen.getByRole('button', { name: /deactivate selected/i }))
    expect(mockDeactivate).not.toHaveBeenCalled()
    expect(mockShowNotification).toHaveBeenCalledWith(
      'warning',
      expect.any(String),
      expect.any(String)
    )
  })
})
