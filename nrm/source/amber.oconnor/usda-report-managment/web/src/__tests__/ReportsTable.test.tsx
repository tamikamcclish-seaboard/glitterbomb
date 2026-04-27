import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReportsTable from '../components/ReportsTable'
import { UsdaReport } from '../types/reports'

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

const renderTable = (
  reports: UsdaReport[] = [makeReport()],
  selectedIds: Set<string> = new Set(),
  overrides: Partial<React.ComponentProps<typeof ReportsTable>> = {}
) =>
  render(
    <ReportsTable
      reports={reports}
      loading={false}
      error={null}
      selectedIds={selectedIds}
      onSelectionChange={vi.fn()}
      onInactivate={vi.fn()}
      {...overrides}
    />
  )

describe('ReportsTable', () => {
  it('renders_report_row_with_name_and_slugId', () => {
    renderTable()
    expect(screen.getByText('Livestock Price Report')).toBeInTheDocument()
    expect(screen.getByText('SL-1234')).toBeInTheDocument()
  })

  it('renders_MPR_chip_with_correct_label', () => {
    renderTable()
    expect(screen.getByText('MPR')).toBeInTheDocument()
  })

  it('search_filters_by_reportName', async () => {
    const user = userEvent.setup()
    const reports = [
      makeReport({ reportId: 'r1', reportName: 'Alpha Report', slugId: 'SL-0001' }),
      makeReport({ reportId: 'r2', reportName: 'Zeta Report', slugId: 'SL-0002' }),
    ]
    renderTable(reports)

    const search = screen.getByRole('textbox', { name: /search reports/i })
    await user.type(search, 'Alpha')

    expect(screen.getByText('Alpha Report')).toBeInTheDocument()
    expect(screen.queryByText('Zeta Report')).not.toBeInTheDocument()
  })

  it('search_filters_by_slugId', async () => {
    const user = userEvent.setup()
    const reports = [
      makeReport({ reportId: 'r1', reportName: 'Alpha Report', slugId: 'SL-AAAA' }),
      makeReport({ reportId: 'r2', reportName: 'Zeta Report', slugId: 'SL-ZZZZ' }),
    ]
    renderTable(reports)

    const search = screen.getByRole('textbox', { name: /search reports/i })
    await user.type(search, 'SL-AAAA')

    expect(screen.getByText('Alpha Report')).toBeInTheDocument()
    expect(screen.queryByText('Zeta Report')).not.toBeInTheDocument()
  })

  it('sort_toggles_direction_on_header_click', async () => {
    const user = userEvent.setup()
    const reports = [
      makeReport({ reportId: 'r1', reportName: 'Alpha Report', slugId: 'SL-0001' }),
      makeReport({ reportId: 'r2', reportName: 'Zeta Report', slugId: 'SL-0002' }),
    ]
    renderTable(reports)

    // Default: sorted asc by reportName → Alpha first (row index 1, row 0 is header)
    const initialRows = screen.getAllByRole('row')
    expect(within(initialRows[1]).getByText('Alpha Report')).toBeInTheDocument()

    // First click on "Report Name" header: already active asc → toggles to desc → Zeta first
    await user.click(screen.getByText('Report Name'))
    const rowsAfterFirstClick = screen.getAllByRole('row')
    expect(within(rowsAfterFirstClick[1]).getByText('Zeta Report')).toBeInTheDocument()

    // Second click: desc → asc → Alpha first again
    await user.click(screen.getByText('Report Name'))
    const rowsAfterSecondClick = screen.getAllByRole('row')
    expect(within(rowsAfterSecondClick[1]).getByText('Alpha Report')).toBeInTheDocument()
  })

  it('selectAll_checkbox_selects_all_rows', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    const reports = [
      makeReport({ reportId: 'r1', reportName: 'Alpha Report', slugId: 'SL-0001' }),
      makeReport({ reportId: 'r2', reportName: 'Zeta Report', slugId: 'SL-0002' }),
    ]
    render(
      <ReportsTable
        reports={reports}
        loading={false}
        error={null}
        selectedIds={new Set()}
        onSelectionChange={onSelectionChange}
        onInactivate={vi.fn()}
      />
    )

    const selectAllCheckbox = screen.getByRole('checkbox', { name: /select all reports/i })
    await user.click(selectAllCheckbox)

    expect(onSelectionChange).toHaveBeenCalledTimes(1)
    const calledWith = onSelectionChange.mock.calls[0][0] as Set<string>
    expect(calledWith.size).toBe(2)
    expect(calledWith.has('r1')).toBe(true)
    expect(calledWith.has('r2')).toBe(true)
  })

  it('empty_state_shows_when_no_match', async () => {
    const user = userEvent.setup()
    renderTable()

    const search = screen.getByRole('textbox', { name: /search reports/i })
    await user.type(search, 'zzz-does-not-exist')

    expect(screen.getByText('No reports match your search.')).toBeInTheDocument()
  })
})
