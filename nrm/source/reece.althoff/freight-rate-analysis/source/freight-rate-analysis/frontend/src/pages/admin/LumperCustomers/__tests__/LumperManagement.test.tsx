// Task 61 — Lumper Customer Management Page unit tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { act } from 'react'
import LumperManagementPage from '../index'
import { lumperService } from '../../../../services'
import { UserProvider } from '../../../../auth/UserProvider'
import type { LumperCustomer } from '../../../../types/admin'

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
  lumperService: {
    getLumperCustomers: vi.fn(),
    addLumperCustomer: vi.fn(),
    removeLumperCustomer: vi.fn(),
  },
}))

// ── Mock data ────────────────────────────────────────────────────────────────
const mockLumpers: LumperCustomer[] = [
  {
    customerNumber: '10008',
    customerName: 'Greenfield Markets',
    level: 'ShipTo',
  },
  {
    customerNumber: '10009-P',
    customerName: 'Fresh Markets Inc',
    level: 'Parent',
    childShipTos: [
      {
        customerNumber: '10009-A',
        customerName: 'Fresh Markets — Des Moines',
        level: 'ShipTo',
        parentCustomerNumber: '10009-P',
      },
    ],
  },
]

// ── Helper ───────────────────────────────────────────────────────────────────
async function renderPage() {
  vi.mocked(lumperService.getLumperCustomers).mockResolvedValue([...mockLumpers])
  vi.mocked(lumperService.addLumperCustomer).mockResolvedValue({
    customerNumber: '99999',
    customerName: '99999',
    level: 'ShipTo',
  })
  vi.mocked(lumperService.removeLumperCustomer).mockResolvedValue(undefined)

  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <UserProvider>
        <LumperManagementPage />
      </UserProvider>
    )
  })
  return result
}

// ── Tests ────────────────────────────────────────────────────────────────────
describe('LumperManagement page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Renders heading containing "Lumper"
  it('renders a heading containing "Lumper"', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /lumper/i, level: 1 })).toBeInTheDocument()
    })
  })

  // 2. Standalone ShipTo customer appears in list
  it('renders "Greenfield Markets" in the lumper list', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByText('Greenfield Markets')).toBeInTheDocument()
    })
  })

  // 3. Parent customer appears in list
  it('renders "Fresh Markets Inc" parent customer in the list', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByText('Fresh Markets Inc')).toBeInTheDocument()
    })
  })

  // 4. Parent row has an expand toggle
  it('parent row has an expand button/toggle', async () => {
    await renderPage()
    await waitFor(() => {
      // Parent row rendered with role="button" and aria-expanded
      const expandToggle = screen.getByRole('button', {
        name: /fresh markets inc.*toggle/i,
      })
      expect(expandToggle).toBeInTheDocument()
      expect(expandToggle).toHaveAttribute('aria-expanded', 'false')
    })
  })

  // 5. After clicking expand, child ship-to appears
  it('shows child "Fresh Markets — Des Moines" after expanding parent row', async () => {
    await renderPage()
    await waitFor(() => screen.getByText('Fresh Markets Inc'))

    const expandToggle = screen.getByRole('button', {
      name: /fresh markets inc.*toggle/i,
    })

    await act(async () => {
      fireEvent.click(expandToggle)
    })

    await waitFor(() => {
      expect(screen.getByText('Fresh Markets — Des Moines')).toBeInTheDocument()
    })
  })

  // 6. Add form has customer number input and level selector (radio)
  it('renders customer number input and level radio buttons in the add form', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByLabelText(/customer number/i)).toBeInTheDocument()
      // Radio buttons for ShipTo and Parent
      const radios = screen.getAllByRole('radio')
      expect(radios.length).toBeGreaterThanOrEqual(2)
    })
  })
})
