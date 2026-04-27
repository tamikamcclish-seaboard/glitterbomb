import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import DashboardPage from '../../pages/DashboardPage'
import { projectService } from '../../services/projectService'
import { issueService } from '../../services/issueService'
import { milestoneService } from '../../services/milestoneService'
import type { ProjectSummary } from '../../services/projectService'
import type { IssueSummary } from '../../services/issueService'
import type { MilestoneDetail } from '../../services/milestoneService'

vi.mock('../../auth/UserContext', () => ({
  useUser: () => ({
    user: { upn: 'user@test.com', displayName: 'Test User', userId: '1' },
    isLoading: false,
  }),
}))

vi.mock('../../services/projectService', () => ({
  projectService: {
    getProjects: vi.fn(),
    getProjectByCode: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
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

vi.mock('../../services/milestoneService', () => ({
  milestoneService: {
    getByProject: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage() {
  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const mockProjects: ProjectSummary[] = [
  {
    id: 1,
    projectCode: 'PROJ01',
    name: 'Alpha Project',
    status: 'Active',
    createdByUpn: 'admin@test.com',
    createdDate: '2024-01-01T00:00:00Z',
    openIssueCount: 2,
    teamNames: ['Dev Team'],
  },
]

const mockIssues: IssueSummary[] = [
  {
    id: 1,
    issueNumber: 1,
    projectId: 1,
    title: 'Test Issue',
    status: 'Open',
    severity: 'Medium',
    priority: 'P2',
    category: 'Bug',
    createdByUpn: 'user@test.com',
    createdDate: '2024-01-01T00:00:00Z',
    rowVersion: 'abc',
  },
]

const mockMilestones: MilestoneDetail[] = [
  {
    id: 1,
    projectId: 1,
    name: 'M1',
    status: 'OnTrack',
    openLinkedIssueCount: 1,
  },
]

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(projectService.getProjects).mockResolvedValue([])
    vi.mocked(issueService.getIssues).mockResolvedValue([])
    vi.mocked(milestoneService.getByProject).mockResolvedValue([])
  })

  it('renders stat cards', async () => {
    renderPage()

    // "Open Issues" also appears as a table column header, so getAllByText is needed
    await waitFor(() => {
      expect(screen.getByText('Blocked / At-Risk Milestones')).toBeInTheDocument()
    })
    expect(screen.getAllByText('Open Issues').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('My Issues')).toBeInTheDocument()
  })

  it('renders project selector with All option', async () => {
    renderPage()

    await waitFor(() => {
      expect(screen.getByText('All')).toBeInTheDocument()
    })
  })

  it('renders milestone health table headers', async () => {
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)
    vi.mocked(issueService.getIssues).mockResolvedValue(mockIssues)
    vi.mocked(milestoneService.getByProject).mockResolvedValue(mockMilestones)

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Milestone Health')).toBeInTheDocument()
    })
    expect(screen.getByRole('columnheader', { name: 'Due Date' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Open Issues' })).toBeInTheDocument()
  })

  it('renders recent issues table headers', async () => {
    vi.mocked(projectService.getProjects).mockResolvedValue(mockProjects)
    vi.mocked(issueService.getIssues).mockResolvedValue(mockIssues)
    vi.mocked(milestoneService.getByProject).mockResolvedValue(mockMilestones)

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Recent Issues')).toBeInTheDocument()
    })
    expect(screen.getByRole('columnheader', { name: 'Title' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Assigned To' })).toBeInTheDocument()
  })
})
