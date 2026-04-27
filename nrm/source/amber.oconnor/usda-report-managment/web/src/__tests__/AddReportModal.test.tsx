import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AddReportModal from '../components/AddReportModal'
import { ApiError } from '../api/apiClient'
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

const mockAddReport = vi.fn()
const mockTriggerReport = vi.fn()

beforeEach(() => {
  mockAddReport.mockReset()
  mockTriggerReport.mockReset()
  mockShowNotification.mockReset()
})

const renderModal = (open = true) =>
  render(
    <AddReportModal
      open={open}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
      addReport={mockAddReport}
      triggerReport={mockTriggerReport}
    />
  )

/** Fill all required step-1 fields with valid data, using the provided user instance */
async function fillValidStep1(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/report name/i), 'Test Report')

  // MUI Select renders with role="combobox" — open and pick option
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /report program/i }))
  await screen.findByRole('listbox')
  fireEvent.click(screen.getByRole('option', { name: 'MPR' }))

  await user.type(screen.getByLabelText(/usda category/i), 'Livestock')
  await user.type(screen.getByLabelText(/source url/i), 'https://example.com')

  // Open Frequency select and pick Weekly
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /frequency/i }))
  await screen.findByRole('listbox')
  fireEvent.click(screen.getByRole('option', { name: 'Weekly' }))

  // Date field
  fireEvent.change(screen.getByLabelText(/data start date/i), { target: { value: '2020-01-01' } })
}

describe('AddReportModal', () => {
  it('step1_renders_all_form_fields', () => {
    renderModal()
    expect(screen.getByLabelText(/report name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/usda category/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/source url/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument()
  })

  it('step1_required_field_validation_shows_errors', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.click(screen.getByRole('button', { name: /save.*continue/i }))

    // At least one "required" error should appear
    const requiredErrors = screen.getAllByText(/required/i)
    expect(requiredErrors.length).toBeGreaterThan(0)
  })

  it('step1_invalid_url_shows_error', async () => {
    const user = userEvent.setup()
    renderModal()

    // Fill name and other text fields with valid values, but URL is http://
    await user.type(screen.getByLabelText(/report name/i), 'Test Report')
    await user.type(screen.getByLabelText(/usda category/i), 'Livestock')
    await user.type(screen.getByLabelText(/source url/i), 'http://example.com')

    await user.click(screen.getByRole('button', { name: /save.*continue/i }))

    expect(screen.getByText(/source url must start with https/i)).toBeInTheDocument()
  })

  it('step1_409_shows_duplicate_name_error', async () => {
    const user = userEvent.setup()
    mockAddReport.mockRejectedValue(new ApiError(409, 'Duplicate'))
    renderModal()

    await fillValidStep1(user)
    await user.click(screen.getByRole('button', { name: /save.*continue/i }))

    await waitFor(() =>
      expect(screen.getByText(/already exists/i)).toBeInTheDocument()
    )
  })

  it('step2_shows_after_successful_step1', async () => {
    const user = userEvent.setup()
    mockAddReport.mockResolvedValue(makeReport())
    renderModal()

    await fillValidStep1(user)
    await user.click(screen.getByRole('button', { name: /save.*continue/i }))

    await waitFor(() =>
      expect(screen.getByText(/step 2 of 2/i)).toBeInTheDocument()
    )
  })

  it('step2_confirm_disabled_until_card_selected', async () => {
    const user = userEvent.setup()
    mockAddReport.mockResolvedValue(makeReport())
    renderModal()

    await fillValidStep1(user)
    await user.click(screen.getByRole('button', { name: /save.*continue/i }))
    await waitFor(() => expect(screen.getByText(/step 2 of 2/i)).toBeInTheDocument())

    // Confirm button is disabled because no card is selected yet
    const confirmBtn = screen.getByRole('button', { name: /^confirm$/i })
    expect(confirmBtn).toBeDisabled()

    // Click Run Now card
    await user.click(screen.getByText('Run Now'))

    // Confirm is now enabled
    expect(confirmBtn).not.toBeDisabled()
  })
})
