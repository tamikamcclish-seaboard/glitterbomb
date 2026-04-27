import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { UserProvider, useUser } from '../auth/UserProvider'
import * as swaAuth from '../auth/swaAuth'

// ── Helpers ──────────────────────────────────────────────────────────────

function TestConsumer() {
  const { user, isLoading } = useUser()
  if (isLoading) return <div>loading</div>
  if (!user) return <div>no-user</div>
  return (
    <div>
      <span data-testid="userId">{user.userId}</span>
      <span data-testid="displayName">{user.displayName}</span>
      <span data-testid="roles">{user.roles.join(',')}</span>
    </div>
  )
}

function renderWithProvider() {
  return render(
    <UserProvider>
      <TestConsumer />
    </UserProvider>
  )
}

// ── Tests: UserProvider ───────────────────────────────────────────────────

describe('UserProvider', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    // Reset any location href mutations
    delete (window as unknown as { location: unknown }).location
    ;(window as unknown as { location: { href: string } }).location = { href: '' }
  })

  it('redirects unauthenticated user to /.auth/login/aad', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue(null)
    vi.spyOn(swaAuth, 'loginWithAad').mockImplementation(() => {
      window.location.href = '/.auth/login/aad'
    })

    renderWithProvider()

    await waitFor(() => {
      expect(swaAuth.loginWithAad).toHaveBeenCalled()
    })
    expect(window.location.href).toContain('/.auth/login/aad')
  })

  it('renders children when user is authenticated', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue({
      userId: 'abc123',
      userDetails: 'jane@company.com',
      identityProvider: 'aad',
      userRoles: ['Executive'],
    })

    renderWithProvider()

    await waitFor(() => {
      expect(screen.getByTestId('userId')).toHaveTextContent('abc123')
    })
    expect(screen.getByTestId('displayName')).toHaveTextContent('jane@company.com')
  })

  it('exposes correct roles array to consumers', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue({
      userId: 'u1',
      userDetails: 'user@co.com',
      identityProvider: 'aad',
      userRoles: ['Executive', 'Delegate'],
    })

    renderWithProvider()

    await waitFor(() => {
      expect(screen.getByTestId('roles')).toHaveTextContent('Executive,Delegate')
    })
  })

  it('shows nothing (null) while auth is resolving', () => {
    // Returns a promise that never resolves
    vi.spyOn(swaAuth, 'getSwaUser').mockReturnValue(new Promise(() => {}))

    const { container } = renderWithProvider()

    // Render returns null while loading, so container is empty
    expect(container.firstChild).toBeNull()
  })

  it('redirects when principal has no userId', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue({
      userId: '',
      userDetails: 'ghost@test.com',
      identityProvider: 'aad',
      userRoles: ['authenticated'],
    })
    const loginSpy = vi.spyOn(swaAuth, 'loginWithAad').mockImplementation(() => {})

    renderWithProvider()

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalled()
    })
  })
})

// ── Tests: useSwaUser hook ────────────────────────────────────────────────

describe('useSwaUser', () => {
  it('returns authenticated user with correct role', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue({
      userId: 'exec1',
      userDetails: 'exec@company.com',
      identityProvider: 'aad',
      userRoles: ['Executive'],
    })

    // Render UserProvider + TestConsumer which uses useUser internally
    render(
      <UserProvider>
        <TestConsumer />
      </UserProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('roles')).toHaveTextContent('Executive')
    })
  })

  it('returns delegate role for delegate user', async () => {
    vi.spyOn(swaAuth, 'getSwaUser').mockResolvedValue({
      userId: 'del1',
      userDetails: 'delegate@company.com',
      identityProvider: 'aad',
      userRoles: ['Delegate'],
    })

    render(
      <UserProvider>
        <TestConsumer />
      </UserProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('roles')).toHaveTextContent('Delegate')
    })
  })
})
