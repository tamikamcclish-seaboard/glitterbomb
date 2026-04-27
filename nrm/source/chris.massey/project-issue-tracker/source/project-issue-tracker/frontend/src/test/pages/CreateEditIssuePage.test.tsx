import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import CreateEditIssuePage from '../../pages/CreateEditIssuePage'
import { projectService } from '../../services/projectService'
import type { ProjectDetail } from '../../services/projectService'

vi.mock('@tiptap/react', () => ({
  useEditor: () => null,
  EditorContent: () => null,
}))

vi.mock('@tiptap/starter-kit', () => ({
  default: {},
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

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate }
})

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderCreatePage() {
  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter initialEntries={['/projects/PROJ01/issues/new']}>
        <Routes>
          <Route path="/projects/:code/issues/new" element={<CreateEditIssuePage />} />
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

describe('CreateEditIssuePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows "New Issue" title in create mode', async () => {
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)

    renderCreatePage()

    await screen.findByText('New Issue')
    expect(screen.getByText('New Issue')).toBeInTheDocument()
  })

  it('cancel button navigates back', async () => {
    const user = userEvent.setup()
    vi.mocked(projectService.getProjectByCode).mockResolvedValue(mockProject)

    renderCreatePage()

    await screen.findByRole('button', { name: /cancel/i })
    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(mockNavigate).toHaveBeenCalledWith(-1)
  })
})
