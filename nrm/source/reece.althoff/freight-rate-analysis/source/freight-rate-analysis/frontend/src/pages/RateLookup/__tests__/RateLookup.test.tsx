import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RateLookup from '../index'
import { customerService, rateCardService } from '../../../services'
import type { Customer, CustomerHistorySummary, WeightHistoryWindow, ShipmentRecord } from '../../../types/customer'
import type { RateCard, RecalculateResponse } from '../../../types/rateCard'

vi.mock('../../../services', () => ({
  customerService: {
    getCustomer: vi.fn(),
    getHistorySummary: vi.fn(),
    getWeightHistory: vi.fn(),
    getShipmentHistory: vi.fn(),
  },
  rateCardService: {
    getRateCard: vi.fn(),
    recalculate: vi.fn(),
  },
}))

// jsdom does not implement ResizeObserver (used by WeightHistoryChart)
;(window as any).ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom does not compute layout — give containers a non-zero clientWidth
Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
  configurable: true,
  value: 800,
})

// ── Sample data ────────────────────────────────────────────────────────────────

const customer10001: Customer = {
  customerNumber: '10001',
  name: 'Tyson Foods Inc',
  city: 'Wichita',
  state: 'KS',
  accountType: 'Direct',
}

const summary10001: CustomerHistorySummary = {
  customerNumber: '10001',
  avgLoadWeight: 42000,
  totalAccessorialCharges: 0,
  dataWindowDays: 365,
  loadCount: 45,
}

const weightHistory10001: WeightHistoryWindow[] = [
  { windowDays: 30,  avgWeight: 42000, minWeight: 38000, maxWeight: 44500, loadCount: 4  },
  { windowDays: 90,  avgWeight: 41500, minWeight: 37000, maxWeight: 44800, loadCount: 12 },
  { windowDays: 180, avgWeight: 41800, minWeight: 36500, maxWeight: 45000, loadCount: 22 },
  { windowDays: 365, avgWeight: 42000, minWeight: 36000, maxWeight: 45000, loadCount: 45 },
]

const rateCard10001: RateCard = {
  customerNumber: '10001',
  latestAvgWeight: 42000,
  rows: [
    { originId: '360', originLabel: 'Guymon, OK',       lh: 9.8, fsc: 1.45, acc: 0, soc: 0, m: 0, totalRate: 11.25, priorRate: 10.58, laneLevel: 'Z3→Z3' },
    { originId: '960', originLabel: 'Saint Joseph, MO', lh: 7.2, fsc: 1.05, acc: 0, soc: 0, m: 0, totalRate: 8.25,  priorRate: 7.76,  laneLevel: 'Z3→Z3' },
    { originId: '440', originLabel: 'Sioux City, IA',   lh: 8.1, fsc: 1.22, acc: 0, soc: 0, m: 0, totalRate: 9.32,  priorRate: 8.76,  laneLevel: 'Z3→Z2' },
  ],
}

const shipments10001: ShipmentRecord[] = [
  { shipmentNumber: 'SH001', date: '2025-01-15', origin: '360', weight: 42000, rate: 11.25 },
]

const customer10006: Customer = {
  customerNumber: '10006',
  name: 'Fairview Foods LLC',
  city: 'Garden City',
  state: 'KS',
  accountType: 'Direct',
}

const summaryNoHistory: CustomerHistorySummary = {
  customerNumber: '10006',
  avgLoadWeight: 0,
  totalAccessorialCharges: 0,
  dataWindowDays: 0,
  loadCount: 0,
}

const recalcResponse: RecalculateResponse = {
  rows: [
    { originId: '360', m: 0, soc: 0, totalRate: 11.25 },
    { originId: '960', m: 0, soc: 0, totalRate: 8.25  },
    { originId: '440', m: 0, soc: 0, totalRate: 9.32  },
  ],
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function renderPage() {
  return render(
    <MemoryRouter>
      <RateLookup />
    </MemoryRouter>
  )
}

function typeAndLookup(customerNumber: string) {
  const input = screen.getByRole('textbox', { name: /customer number/i })
  fireEvent.change(input, { target: { value: customerNumber } })
  fireEvent.click(screen.getByRole('button', { name: 'Look Up' }))
}

function setupHappyPath() {
  vi.mocked(customerService.getCustomer).mockResolvedValue(customer10001)
  vi.mocked(customerService.getHistorySummary).mockResolvedValue(summary10001)
  vi.mocked(customerService.getWeightHistory).mockResolvedValue(weightHistory10001)
  vi.mocked(customerService.getShipmentHistory).mockResolvedValue(shipments10001)
  vi.mocked(rateCardService.getRateCard).mockResolvedValue(rateCard10001)
  vi.mocked(rateCardService.recalculate).mockResolvedValue(recalcResponse)
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('RateLookup page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  // ── 1. Empty state ─────────────────────────────────────────────────────────
  it('renders "Ad-Hoc Rate Lookup" heading on first render', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Ad-Hoc Rate Lookup' })).toBeInTheDocument()
  })

  // ── 2. Empty state ─────────────────────────────────────────────────────────
  it('renders "Look Up" button on first render', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Look Up' })).toBeInTheDocument()
  })

  // ── 3. Unknown customer ────────────────────────────────────────────────────
  it('shows error message when customer is not found', async () => {
    vi.mocked(customerService.getCustomer).mockResolvedValue(null)
    vi.mocked(customerService.getHistorySummary).mockResolvedValue(null)
    vi.mocked(customerService.getWeightHistory).mockResolvedValue([])
    renderPage()
    typeAndLookup('99999')
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Customer not found')
    })
  })

  // ── 4. Known customer — CustomerSummaryCard ────────────────────────────────
  it('shows customer name in CustomerSummaryCard after successful lookup', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      expect(screen.getByText('Tyson Foods Inc')).toBeInTheDocument()
    })
  })

  // ── 5. Known customer — avgWeight ─────────────────────────────────────────
  it('shows avgWeight "42,000" in CustomerSummaryCard after successful lookup', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      const summaryRegion = screen.getByRole('region', { name: /customer summary/i })
      expect(within(summaryRegion).getByText(/42,000/)).toBeInTheDocument()
    })
  })

  // ── 6. Known customer — WeightHistoryChart SVG ────────────────────────────
  it('renders WeightHistoryChart SVG after successful lookup', async () => {
    setupHappyPath()
    const { container } = renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      expect(container.querySelector('svg')).not.toBeNull()
    })
  })

  // ── 7. Known customer — RateCardTable ─────────────────────────────────────
  it('renders RateCardTable with 3 rows after successful lookup', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      const rateTable = screen.getByRole('table', { name: /freight rate card/i })
      expect(rateTable).toBeInTheDocument()
      const rows = rateTable.querySelectorAll('tbody tr')
      expect(rows.length).toBe(3)
    })
  })

  // ── 8. No history ──────────────────────────────────────────────────────────
  it('shows no-history message when customer has no shipment history', async () => {
    vi.mocked(customerService.getCustomer).mockResolvedValue(customer10006)
    vi.mocked(customerService.getHistorySummary).mockResolvedValue(summaryNoHistory)
    vi.mocked(customerService.getWeightHistory).mockResolvedValue([])
    vi.mocked(customerService.getShipmentHistory).mockResolvedValue([])
    vi.mocked(rateCardService.getRateCard).mockResolvedValue(null)
    renderPage()
    typeAndLookup('10006')
    await waitFor(() => {
      expect(screen.getByText(/No shipment history found for this customer/i)).toBeInTheDocument()
    })
  })

  // ── 9. Tab switching ───────────────────────────────────────────────────────
  it('shows shipment table after clicking "Shipment Records" tab', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      expect(screen.getByText('Tyson Foods Inc')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /shipment records/i }))
    await waitFor(() => {
      expect(screen.getByRole('table', { name: /shipment records/i })).toBeInTheDocument()
    })
  })

  // ── 10. Recalculate ────────────────────────────────────────────────────────
  it('calls rateCardService.recalculate once when Recalculate button is clicked', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /recalculate/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /recalculate/i }))
    expect(vi.mocked(rateCardService.recalculate)).toHaveBeenCalledTimes(1)
  })

  // ── 11. Look Up Another ───────────────────────────────────────────────────
  it('returns to empty state when "Look Up Another" is clicked', async () => {
    setupHappyPath()
    renderPage()
    typeAndLookup('10001')
    await waitFor(() => {
      expect(screen.getByText('Tyson Foods Inc')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /look up another/i }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ad-Hoc Rate Lookup' })).toBeInTheDocument()
      expect(screen.queryByText('Tyson Foods Inc')).not.toBeInTheDocument()
    })
  })

  // ── 12. Journey 2 smoke test ──────────────────────────────────────────────
  it('smoke test: full lookup → all 3 sections visible → look up another → empty state', async () => {
    setupHappyPath()
    const { container } = renderPage()
    typeAndLookup('10001')

    // All 3 sections must be visible
    await waitFor(() => {
      expect(screen.getByRole('region', { name: /customer summary/i })).toBeInTheDocument()
      expect(container.querySelector('svg')).not.toBeNull()
      expect(screen.getByRole('table', { name: /freight rate card/i })).toBeInTheDocument()
    })

    // Return to empty state via Look Up Another
    fireEvent.click(screen.getByRole('button', { name: /look up another/i }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ad-Hoc Rate Lookup' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: /customer summary/i })).not.toBeInTheDocument()
    })
  })
})
