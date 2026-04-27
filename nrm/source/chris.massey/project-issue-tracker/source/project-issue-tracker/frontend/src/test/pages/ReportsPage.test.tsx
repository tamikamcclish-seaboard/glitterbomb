import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ReportsPage from '../../pages/ReportsPage'
import { projectService } from '../../services/projectService'
import { reportService } from '../../services/reportService'
import type { ProjectDetail } from '../../services/projectService'
import type { ProjectStatusReport } from '../../services/reportService'

vi.mock('../../services/projectService', () => ({
  projectService: {
    getProjects: vi.fn(),
    getProjectByCode: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
}))

vi.mock('../../services/reportService', () => ({
  reportService: {
    getStatusReport: vi.fn(),
  },
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage(code = 'PROJ01') {
  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter initialEntries={[`/projects/${code}/reports`]}>
        <Routes>
          <Route path="/projects/:code/reports" element={<ReportsPage />} />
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

const mockReport: ProjectStatusReport = {
  projectCode: 'PROJ01',
  projectName: 'Alpha Project',
  status: 'Active',
  projectManagerUpn: 'pm@test.com',
  teamNames: ['Dev Team'],
  milestones: [],
  issues: [
    {
      issueRef: 'PROJ01-001',
      title: 'Sample Issue',
      status: 'Open',
      severity: 'Medium',
      priority: 'P2',
      category: 'Bug',
      createdDate: '2024-01-01T00:00:00Z',
    },
  ],
}

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders Generate Report button after project loads', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)

    renderPage()

    await screen.findByRole('button', { name: /Generate Report/i })
    expect(screen.getByRole('button', { name: /Generate Report/i })).toBeInTheDocument()
  })

  it('clicking Generate Report fetches and displays report', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(reportService.getStatusReport).mockResolvedValue(mockReport)

    renderPage()

    const generateBtn = await screen.findByRole('button', { name: /Generate Report/i })
    await userEvent.click(generateBtn)

    await waitFor(() => {
      expect(vi.mocked(reportService.getStatusReport)).toHaveBeenCalledWith(1)
    })
    await screen.findByText('Alpha Project')
  })

  it('report shows project name and issues section', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)
    vi.mocked(reportService.getStatusReport).mockResolvedValue(mockReport)

    renderPage()

    const generateBtn = await screen.findByRole('button', { name: /Generate Report/i })
    await userEvent.click(generateBtn)

    await screen.findByText('Issues (1)')
    expect(screen.getByText('PROJ01-001')).toBeInTheDocument()
    expect(screen.getByText('Sample Issue')).toBeInTheDocument()
  })
})
