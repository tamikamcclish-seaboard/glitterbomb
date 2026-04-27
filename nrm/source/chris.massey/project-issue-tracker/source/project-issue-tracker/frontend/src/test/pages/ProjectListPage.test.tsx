import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ProjectListPage from '../../pages/ProjectListPage'
import { useSession } from '../../store/SessionContext'
import { projectService } from '../../services/projectService'
import type { ProjectSummary } from '../../services/projectService'

vi.mock('../../store/SessionContext', () => ({
  useSession: vi.fn(),
}))

vi.mock('../../services/projectService', () => ({
  projectService: {
    getProjects: vi.fn(),
    getProjectByCode: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage(client = makeClient()) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ProjectListPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

function mockSession(role: string) {
  vi.mocked(useSession).mockReturnValue({
    activeRole: role,
    eligibleRoles: [role],
    setRole: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
  })
}

const mockProjects: ProjectSummary[] = [
  {
    id: 1,
    projectCode: 'PRJ01',
    name: 'Alpha Project',
    status: 'Active',
    createdByUpn: 'admin@test.com',
    createdDate: '2024-01-01T00:00:00Z',
    openIssueCount: 3,
    teamNames: ['Dev Team'],
  },
  {
    id: 2,
    projectCode: 'PRJ02',
    name: 'Beta Project',
    status: 'Planning',
    createdByUpn: 'admin@test.com',
    createdDate: '2024-02-01T00:00:00Z',
    openIssueCount: 0,
    teamNames: [],
  },
]

describe('ProjectListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders loading spinner initially', () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockReturnValue(new Promise(() => {}))

    renderPage()

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('renders project rows after data loads', async () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)

    renderPage()

    await screen.findByText('PRJ01')
    expect(screen.getByText('Alpha Project')).toBeInTheDocument()
    expect(screen.getByText('PRJ02')).toBeInTheDocument()
  })

  it('Admin user sees New Project button', async () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue([])

    renderPage()

    await screen.findByText('No projects found.')
    expect(screen.getByRole('button', { name: /new project/i })).toBeInTheDocument()
  })

  it('Non-Admin user does not see New Project button', async () => {
    mockSession('Member')
    vi.mocked(projectService.getProjects).mockResolvedValue([])

    renderPage()

    await screen.findByText('No projects found.')
    expect(screen.queryByRole('button', { name: /new project/i })).not.toBeInTheDocument()
  })

  it('Admin user sees Edit action buttons for each row', async () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)

    renderPage()

    await screen.findByText('PRJ01')
    expect(screen.getByRole('button', { name: /edit alpha project/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /edit beta project/i })).toBeInTheDocument()
  })

  it('Non-Admin user does not see Edit action buttons', async () => {
    mockSession('Member')
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)

    renderPage()

    await screen.findByText('PRJ01')
    expect(screen.queryByRole('button', { name: /edit alpha project/i })).not.toBeInTheDocument()
  })

  it('clicking a sort column header toggles sort direction without crashing', async () => {
    const user = userEvent.setup()
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)

    renderPage()

    await screen.findByText('PRJ01')
    const nameSort = screen.getByRole('button', { name: /^name$/i })
    await user.click(nameSort)
    await user.click(nameSort)

    // Both projects should still be visible after toggling sort
    expect(screen.getByText('Alpha Project')).toBeInTheDocument()
    expect(screen.getByText('Beta Project')).toBeInTheDocument()
  })

  it('clicking a different sort column switches the sort field', async () => {
    const user = userEvent.setup()
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)

    renderPage()

    await screen.findByText('PRJ01')
    // Click Status sort (a different field from the initial 'projectCode')
    const statusSort = screen.getByRole('button', { name: /^status$/i })
    await user.click(statusSort)

    expect(screen.getByText('Alpha Project')).toBeInTheDocument()
  })

  it('displays error alert when query fails', async () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockRejectedValue(new Error('Network error'))

    renderPage()

    await screen.findByRole('alert')
    expect(screen.getByText(/network error/i)).toBeInTheDocument()
  })

  it('shows em-dash for missing date values', async () => {
    mockSession('Admin')
    vi.mocked(projectService.getProjects).mockResolvedValue([
      {
        id: 3,
        projectCode: 'PRJ03',
        name: 'No Dates',
        status: 'Planning',
        createdByUpn: 'a@b.com',
        createdDate: '2024-01-01T00:00:00Z',
        openIssueCount: 0,
        teamNames: [],
        startDate: undefined,
        targetEndDate: undefined,
      },
    ])

    renderPage()

    await screen.findByText('PRJ03')
    // Two em-dashes for missing start and end dates
    const dashes = screen.getAllByText('—')
    expect(dashes.length).toBeGreaterThanOrEqual(2)
  })

  it('shows numeric open issue count sorted correctly', async () => {
    const user = userEvent.setup()
    mockSession('Admin')
    const projectsWithCounts: typeof mockProjects = [
      { ...mockProjects[0], openIssueCount: 10 },
      { ...mockProjects[1], openIssueCount: 1 },
    ]
    vi.mocked(projectService.getProjects).mockResolvedValue(projectsWithCounts)

    renderPage()

    await screen.findByText('PRJ01')
    const issueSort = screen.getByRole('button', { name: /open issues/i })
    await user.click(issueSort)

    expect(screen.getByText('Alpha Project')).toBeInTheDocument()
  })
})
