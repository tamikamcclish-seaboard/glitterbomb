import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AdminGuard } from './AdminGuard'
import { useCurrentUser } from '../../auth/UserProvider'

vi.mock('../../auth/UserProvider', () => ({
  useCurrentUser: vi.fn(),
}))

const mockUseCurrentUser = vi.mocked(useCurrentUser)

describe('AdminGuard', () => {
  it('renders children when isAdmin=true and isLoading=false', () => {
    mockUseCurrentUser.mockReturnValue({ user: null, isAdmin: true, isLoading: false })

    render(
      <MemoryRouter>
        <AdminGuard>
          <span>Protected Content</span>
        </AdminGuard>
      </MemoryRouter>
    )

    expect(screen.getByText('Protected Content')).toBeInTheDocument()
  })

  it('does not render children and redirects when isAdmin=false and isLoading=false', () => {
    mockUseCurrentUser.mockReturnValue({ user: null, isAdmin: false, isLoading: false })

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminGuard>
          <span>Protected Content</span>
        </AdminGuard>
      </MemoryRouter>
    )

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
  })

  it('renders nothing when isLoading=true', () => {
    mockUseCurrentUser.mockReturnValue({ user: null, isAdmin: false, isLoading: true })

    const { container } = render(
      <MemoryRouter>
        <AdminGuard>
          <span>Protected Content</span>
        </AdminGuard>
      </MemoryRouter>
    )

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
    expect(container.firstChild).toBeNull()
  })
})
