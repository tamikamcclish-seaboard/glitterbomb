import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ADUserSearch from '../../components/shared/ADUserSearch'
import { userService } from '../../services/userService'

vi.mock('../../services/userService', () => ({
  userService: {
    search: vi.fn(),
  },
}))

const mockUsers = [
  {
    displayName: 'Chris Massey',
    email: 'cm@test.com',
    userPrincipalName: 'chris.massey@test.com',
  },
]

describe('ADUserSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without crashing with empty value', () => {
    render(<ADUserSearch value="" onChange={vi.fn()} />)
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('does not call API when input has fewer than 2 characters', async () => {
    const user = userEvent.setup()
    render(<ADUserSearch value="" onChange={vi.fn()} />)

    await user.type(screen.getByRole('combobox'), 'a')
    // Wait longer than the 300ms debounce to ensure it would have fired if triggered
    await new Promise(r => setTimeout(r, 400))

    expect(vi.mocked(userService.search)).not.toHaveBeenCalled()
  })

  it('calls API after debounce when input has 2+ characters', async () => {
    vi.mocked(userService.search).mockResolvedValue(mockUsers)
    const user = userEvent.setup()
    render(<ADUserSearch value="" onChange={vi.fn()} />)

    await user.type(screen.getByRole('combobox'), 'ch')

    await waitFor(() => {
      expect(vi.mocked(userService.search)).toHaveBeenCalledWith('ch')
    }, { timeout: 1000 })
  })

  it('shows options in dropdown after API response', async () => {
    vi.mocked(userService.search).mockResolvedValue(mockUsers)
    const user = userEvent.setup()
    render(<ADUserSearch value="" onChange={vi.fn()} />)

    await user.type(screen.getByRole('combobox'), 'ch')

    await screen.findByRole('option', { name: /Chris Massey/ })
  })

  it('calls onChange with correct UPN when option selected', async () => {
    vi.mocked(userService.search).mockResolvedValue(mockUsers)
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<ADUserSearch value="" onChange={onChange} />)

    await user.type(screen.getByRole('combobox'), 'ch')
    const option = await screen.findByRole('option', { name: /Chris Massey/ })
    await user.click(option)

    expect(onChange).toHaveBeenCalledWith('chris.massey@test.com', 'Chris Massey')
  })

  it('shows loading indicator during fetch', async () => {
    vi.mocked(userService.search).mockReturnValue(new Promise(() => {}))
    const user = userEvent.setup()
    render(<ADUserSearch value="" onChange={vi.fn()} />)

    await user.type(screen.getByRole('combobox'), 'ch')

    await screen.findByRole('progressbar')
  })
})
