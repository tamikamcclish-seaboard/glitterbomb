import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import IssueListPage from '../../pages/IssueListPage'
import { useSession } from '../../store/SessionContext'
import { issueService } from '../../services/issueService'
import type { IssueSummary } from '../../services/issueService'
import { projectService } from '../../services/projectService'
import type { ProjectDetail } from '../../services/projectService'

vi.mock('../../store/SessionContext', () => ({
  useSession: vi.fn(),
}))

vi.mock('../../services/issueService', () => ({
  issueService: {
    getIssues: vi.fn(),
    getIssueByNumber: vi.fn(),
    getComments: vi.fn(),
    createIssue: vi.fn(),
    updateIssue: vi.fn(),
    patchIssueStatus: vi.fn(),
    addComment: vi.fn(),
  },
}))

vi.mock('../../services/projectService', () => ({
  projectService: {
    getProjects: vi.fn(),
    getProjectByCode: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
}))

vi.mock('../../components/issues/IssueFilters', () => ({
  default: () => null,
}))

vi.mock('../../components/issues/IssueTable', () => ({
  default: ({ issues }: { issues: IssueSummary[] }) => (
    <ul>
      {issues.map(i => (
        <li key={i.id} data-testid="issue-row">
          {i.title}
        </li>
      ))}
    </ul>
  ),
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage(role = 'Admin') {
  vi.mocked(useSession).mockReturnValue({
    activeRole: role,
    eligibleRoles: [role],
    setRole: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
  })

  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter initialEntries={['/projects/PROJ01/issues']}>
        <Routes>
          <Route path="/projects/:code/issues" element={<IssueListPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const mockProject: ProjectDetail = {
  id: 1,
  projectCode: 'PROJ01',
  name: 'Alpha Project',
  status: 'Active',
  createdByUpn: 'admin@test.com',
  createdDate: '2024-01-01T00:00:00Z',
  milestones: [],
  members: [],
}

const mockIssues: IssueSummary[] = [
  {
    id: 1,
    issueNumber: 1,
    projectId: 1,
    title: 'First Issue',
    status: 'Open',
    severity: 'Medium',
    priority: 'P2',
    category: 'Bug',
    createdByUpn: 'user@test.com',
    createdDate: '2024-01-01T00:00:00Z',
    rowVersion: 'abc',
  },
  {
    id: 2,
    issueNumber: 2,
    projectId: 1,
    title: 'Second Issue',
    status: 'InProgress',
    severity: 'High',
    priority: 'P1',
    category: 'Task',
    createdByUpn: 'user@test.com',
    createdDate: '2024-01-02T00:00:00Z',
    rowVersion: 'def',
  },
]

describe('IssueListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders loading spinner while data is fetching', () => {
    vi.mocked(projectService.getProjectByCode).mockReturnValue(new Promise(() => {}))
    vi.mocked(issueService.getIssues).mockReturnValue(new Promise(() => {}))

    renderPage()

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('renders issue rows when data is loaded', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssues).mockResolvedValue(mockIssues)

    renderPage()

    await screen.findByText('First Issue')
    expect(screen.getByText('Second Issue')).toBeInTheDocument()
  })

  it('New Issue button visible for Admin role', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssues).mockResolvedValue([])

    renderPage('Admin')

    await screen.findByRole('button', { name: /new issue/i })
    expect(screen.getByRole('button', { name: /new issue/i })).toBeInTheDocument()
  })

  it('New Issue button hidden for Viewer role', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssues).mockResolvedValue([])

    renderPage('Viewer')

    // Wait for page to finish loading
    await screen.findByText(/Issues — PROJ01/i)
    expect(screen.queryByRole('button', { name: /new issue/i })).not.toBeInTheDocument()
  })
})
