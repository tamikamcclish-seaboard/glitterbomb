// Task 57 — User Management Page unit tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { act } from 'react'
import UserManagementPage from '../index'
import { adminService } from '../../../../services'
import { UserProvider } from '../../../../auth/UserProvider'
import type { AppUser } from '../../../../types/admin'

// ── Mock swaAuth — current user is reece.althoff (admin) ─────────────────────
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
    getUsers: vi.fn(),
    searchUsers: vi.fn(),
    addUser: vi.fn(),
    removeUser: vi.fn(),
  },
}))

// ── Mock data ────────────────────────────────────────────────────────────────
const mockUsers: AppUser[] = [
  { userId: 'user-001', displayName: 'Reece Althoff', email: 'reece.althoff@seaboardfoods.com', isAdmin: true },
  { userId: 'user-002', displayName: 'Jane Smith',    email: 'jane.smith@seaboardfoods.com',    isAdmin: true },
  { userId: 'user-003', displayName: 'Bob Johnson',   email: 'bob.johnson@seaboardfoods.com',   isAdmin: false },
]

// ── Helper ───────────────────────────────────────────────────────────────────
async function renderPage() {
  vi.mocked(adminService.getUsers).mockResolvedValue([...mockUsers])
  vi.mocked(adminService.searchUsers).mockResolvedValue([])
  vi.mocked(adminService.removeUser).mockResolvedValue(undefined)

  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <UserProvider>
        <UserManagementPage />
      </UserProvider>
    )
  })
  return result
}

// ── Tests ────────────────────────────────────────────────────────────────────
describe('UserManagement page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Renders heading
  it('renders "User Management" heading', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /user management/i, level: 1 })).toBeInTheDocument()
    })
  })

  // 2. Admin users table lists Reece Althoff and Jane Smith
  it('shows both admin users in the table', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByText('Reece Althoff')).toBeInTheDocument()
      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
    })
  })

  // 3. Search input is present
  it('renders a search input for adding users', async () => {
    await renderPage()
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: /search users/i })).toBeInTheDocument()
    })
  })

  // 4. Self-row (Reece Althoff) has no Remove button
  it('does not render a Remove button on the self-row', async () => {
    await renderPage()
    await waitFor(() => screen.getByText('Reece Althoff'))

    // Get the row containing "Reece Althoff"
    const selfCell = screen.getByText('Reece Althoff')
    const selfRow = selfCell.closest('tr')!
    // No Remove button in self row
    const removeButtonsInSelfRow = selfRow.querySelectorAll('button')
    expect(removeButtonsInSelfRow.length).toBe(0)
  })

  // 5. Non-self admin row (Jane Smith) has a Remove button that is enabled
  it('renders an enabled Remove button on a non-self admin row', async () => {
    await renderPage()
    await waitFor(() => screen.getByText('Jane Smith'))

    const janeCell = screen.getByText('Jane Smith')
    const janeRow = janeCell.closest('tr')!
    const removeBtn = janeRow.querySelector('button')
    expect(removeBtn).toBeInTheDocument()
    expect(removeBtn).not.toBeDisabled()
  })

  // 6. Clicking Remove on a non-self row opens the confirm dialog
  it('shows confirm dialog when Remove is clicked for a non-self user', async () => {
    await renderPage()
    await waitFor(() => screen.getByText('Jane Smith'))

    const janeCell = screen.getByText('Jane Smith')
    const janeRow = janeCell.closest('tr')!
    const removeBtn = janeRow.querySelector('button')!

    await act(async () => {
      fireEvent.click(removeBtn)
    })

    await waitFor(() => {
      // Confirm dialog rendered with role="dialog"
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(screen.getByText(/remove admin/i)).toBeInTheDocument()
    })
  })
})
