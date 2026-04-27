import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { UserProvider, useCurrentUser } from './UserProvider'

vi.mock('./swaAuth', () => ({
  getSwaUser: vi.fn().mockResolvedValue({
    userId: 'mock-user-id',
    userDetails: 'test@seaboardfoods.com',
    userRoles: ['authenticated', 'admin'],
    identityProvider: 'aad',
  }),
}))

function TestConsumer() {
  const { isLoading, isAdmin } = useCurrentUser()
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="admin">{String(isAdmin)}</span>
    </div>
  )
}

describe('UserProvider', () => {
  it('isLoading transitions to false after user resolves', async () => {
    render(
      <UserProvider>
        <TestConsumer />
      </UserProvider>
    )
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
  })

  it('isAdmin is true when the mock user has the admin role', async () => {
    render(
      <UserProvider>
        <TestConsumer />
      </UserProvider>
    )
    await waitFor(() => {
      expect(screen.getByTestId('admin').textContent).toBe('true')
    })
  })
})

describe('useCurrentUser outside UserProvider', () => {
  it('returns default context values (user: null, isAdmin: false, isLoading: true)', () => {
    let contextValue: ReturnType<typeof useCurrentUser> | undefined

    function Extractor() {
      contextValue = useCurrentUser()
      return null
    }

    render(<Extractor />)

    expect(contextValue?.user).toBeNull()
    expect(contextValue?.isAdmin).toBe(false)
    expect(contextValue?.isLoading).toBe(true)
  })
})
