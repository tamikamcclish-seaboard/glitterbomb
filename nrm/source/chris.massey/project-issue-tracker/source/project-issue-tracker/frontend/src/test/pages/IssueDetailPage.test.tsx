import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import IssueDetailPage from '../../pages/IssueDetailPage'
import { useSession } from '../../store/SessionContext'
import { issueService } from '../../services/issueService'
import type { IssueDetail, IssueComment } from '../../services/issueService'
import { projectService } from '../../services/projectService'
import type { ProjectDetail } from '../../services/projectService'

vi.mock('@tiptap/react', () => ({
  useEditor: () => null,
  EditorContent: () => null,
}))

vi.mock('@tiptap/starter-kit', () => ({
  default: {},
}))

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

vi.mock('../../components/issues/CommentThread', () => ({
  default: () => null,
}))

vi.mock('../../components/issues/ResolutionSection', () => ({
  default: () => <div data-testid="resolution-section" />,
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage(role = 'Admin', issueNum = '1') {
  vi.mocked(useSession).mockReturnValue({
    activeRole: role,
    eligibleRoles: [role],
    setRole: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
  })

  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter initialEntries={[`/projects/PROJ01/issues/number/${issueNum}`]}>
        <Routes>
          <Route
            path="/projects/:code/issues/number/:num"
            element={<IssueDetailPage />}
          />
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

function makeMockIssue(overrides: Partial<IssueDetail> = {}): IssueDetail {
  return {
    id: 1,
    issueNumber: 1,
    projectId: 1,
    title: 'A Sample Issue',
    status: 'Open',
    severity: 'Medium',
    priority: 'P2',
    category: 'Bug',
    createdByUpn: 'creator@test.com',
    createdDate: '2024-01-01T00:00:00Z',
    rowVersion: 'abc123',
    ...overrides,
  }
}

const mockComments: IssueComment[] = []

describe('IssueDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders issue title from mock data', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssueByNumber).mockResolvedValue(makeMockIssue())
    vi.mocked(issueService.getComments).mockResolvedValue(mockComments)

    renderPage()

    await screen.findByText('A Sample Issue')
    expect(screen.getByText('A Sample Issue')).toBeInTheDocument()
  })

  it('Edit button hidden for Viewer role', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssueByNumber).mockResolvedValue(makeMockIssue())
    vi.mocked(issueService.getComments).mockResolvedValue(mockComments)

    renderPage('Viewer')

    await screen.findByText('A Sample Issue')
    expect(screen.queryByRole('button', { name: /edit issue/i })).not.toBeInTheDocument()
  })

  it('Edit button visible for Admin role', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssueByNumber).mockResolvedValue(makeMockIssue())
    vi.mocked(issueService.getComments).mockResolvedValue(mockComments)

    renderPage('Admin')

    await screen.findByRole('button', { name: /edit issue/i })
    expect(screen.getByRole('button', { name: /edit issue/i })).toBeInTheDocument()
  })

  it('ResolutionSection shown when status is Resolved', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssueByNumber).mockResolvedValue(
      makeMockIssue({ status: 'Resolved', resolvedByUpn: 'user@test.com' })
    )
    vi.mocked(issueService.getComments).mockResolvedValue(mockComments)

    renderPage()

    await screen.findByText('A Sample Issue')
    expect(screen.getByTestId('resolution-section')).toBeInTheDocument()
  })

  it('ResolutionSection hidden when status is Open', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(issueService.getIssueByNumber).mockResolvedValue(makeMockIssue({ status: 'Open' }))
    vi.mocked(issueService.getComments).mockResolvedValue(mockComments)

    renderPage()

    await screen.findByText('A Sample Issue')
    expect(screen.queryByTestId('resolution-section')).not.toBeInTheDocument()
  })
})
