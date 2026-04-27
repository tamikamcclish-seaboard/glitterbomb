import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import InactiveTable from '../components/InactiveTable'
import { InactiveReportView, UsdaReport } from '../types/reports'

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

const makeInactiveReport = (overrides: Partial<InactiveReportView> = {}): InactiveReportView => ({
  ...makeReport({ status: 'Inactive' }),
  inactivation: {
    inactivationId: 'i1',
    reportId: 'r1',
    inactivatedDate: '2024-03-22',
    inactivatedByUpn: 'admin@seaboard.com',
    inactivatedByDisplayName: 'Admin User',
    reason: 'No longer needed for business operations',
  },
  ...overrides,
})

const renderTable = (
  reports: InactiveReportView[] = [makeInactiveReport()],
  selectedIds: Set<string> = new Set()
) =>
  render(
    <InactiveTable
      reports={reports}
      loading={false}
      error={null}
      selectedIds={selectedIds}
      onSelectionChange={vi.fn()}
    />
  )

describe('InactiveTable', () => {
  it('renders_inactive_report_name', () => {
    renderTable()
    expect(screen.getByText('Cattle Report')).toBeInTheDocument()
  })

  it('renders_date_range_two_lines', () => {
    renderTable()
    expect(screen.getByText(/2020/)).toBeInTheDocument()
    expect(screen.getByText(/2024/)).toBeInTheDocument()
  })

  it('renders_status_chip_inactive', () => {
    renderTable()
    expect(screen.getByText('Inactive')).toBeInTheDocument()
  })

  it('no_actions_column_present', () => {
    renderTable()
    expect(screen.queryByRole('button', { name: /inactivate/i })).toBeNull()
  })

  it('search_filters_by_reportName', async () => {
    const user = userEvent.setup()
    const reports = [
      makeInactiveReport({ reportId: 'r1', reportName: 'Cattle Report', slugId: 'SL-0001' }),
      makeInactiveReport({ reportId: 'r2', reportName: 'Hog Report', slugId: 'SL-0002' }),
    ]
    renderTable(reports)

    const search = screen.getByRole('textbox', { name: /search inactive reports/i })
    await user.type(search, 'Cattle')

    expect(screen.getByText('Cattle Report')).toBeInTheDocument()
    expect(screen.queryByText('Hog Report')).not.toBeInTheDocument()
  })
})
