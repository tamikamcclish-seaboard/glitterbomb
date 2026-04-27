import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ProjectSetupForm from '../../components/projects/ProjectSetupForm'
import { projectService } from '../../services/projectService'
import { memberService } from '../../services/memberService'
import type { ProjectDetail } from '../../services/projectService'

import type { ProjectMemberSummary } from '../../services/projectService'

vi.mock('../../services/projectService', () => ({
  projectService: {
    getProjects: vi.fn(),
    getProjectByCode: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
}))

vi.mock('../../services/memberService', () => ({
  memberService: {
    getMembers: vi.fn(),
    addMember: vi.fn(),
    removeMember: vi.fn(),
  },
}))

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function renderForm(project?: ProjectDetail) {
  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter>
        <ProjectSetupForm project={project} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const mockProjectDetail: ProjectDetail = {
  id: 1,
  projectCode: 'PROJ01',
  name: 'Existing Project',
  status: 'Active',
  createdByUpn: 'admin@test.com',
  createdDate: '2024-01-01T00:00:00Z',
  milestones: [],
  members: [],
}

describe('ProjectSetupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('create mode — projectCode field is enabled', () => {
    renderForm()

    const input = screen.getByRole('textbox', { name: /project code/i })
    expect(input).not.toBeDisabled()
  })

  it('edit mode — projectCode field is disabled', () => {
    renderForm(mockProjectDetail)

    const input = screen.getByRole('textbox', { name: /project code/i })
    expect(input).toBeDisabled()
  })

  it('Members tab shows "Save project first" message in create mode', async () => {
    const user = userEvent.setup()
    renderForm()

    const membersTab = screen.getByRole('tab', { name: /members/i })
    await user.click(membersTab)

    expect(screen.getByText(/save the project first to manage members/i)).toBeInTheDocument()
  })

  it('submitting valid metadata form in create mode calls createProject', async () => {
    const user = userEvent.setup()
    vi.mocked(projectService.createProject).mockResolvedValue(mockProjectDetail)
    renderForm()

    await user.type(screen.getByRole('textbox', { name: /project code/i }), 'NEWPROJ')
    await user.type(screen.getByRole('textbox', { name: /^name/i }), 'New Project Name')
    await user.click(screen.getByRole('button', { name: /create project/i }))

    await waitFor(() => {
      expect(vi.mocked(projectService.createProject)).toHaveBeenCalledOnce()
    })
    expect(vi.mocked(projectService.createProject)).toHaveBeenCalledWith(
      expect.objectContaining({ projectCode: 'NEWPROJ', name: 'New Project Name' })
    )
  })

  it('submitting valid metadata form in edit mode calls updateProject', async () => {
    const user = userEvent.setup()
    vi.mocked(projectService.updateProject).mockResolvedValue(mockProjectDetail)
    vi.mocked(memberService.getMembers).mockResolvedValue([])
    renderForm(mockProjectDetail)

    const nameInput = screen.getByRole('textbox', { name: /^name/i })
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Name')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      expect(vi.mocked(projectService.updateProject)).toHaveBeenCalledOnce()
    })
    expect(vi.mocked(projectService.updateProject)).toHaveBeenCalledWith(
      mockProjectDetail.id,
      expect.objectContaining({ name: 'Updated Name' })
    )
  })

  it('edit mode — Members tab shows member rows when members exist', async () => {
    const user = userEvent.setup()
    const members: ProjectMemberSummary[] = [
      { id: 1, userUpn: 'alice@test.com', displayName: 'Alice', role: 'Admin', isActive: true },
      { id: 2, userUpn: 'bob@test.com', displayName: 'Bob', role: 'Member', isActive: false },
    ]
    vi.mocked(memberService.getMembers).mockResolvedValue(members)
    const projectWithMembers = { ...mockProjectDetail, members }
    renderForm(projectWithMembers)

    await user.click(screen.getByRole('tab', { name: /members/i }))

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('alice@test.com')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add member/i })).toBeInTheDocument()
  })

  it('edit mode — Members tab shows empty message when no members', async () => {
    const user = userEvent.setup()
    vi.mocked(memberService.getMembers).mockResolvedValue([])
    renderForm({ ...mockProjectDetail, members: [] })

    await user.click(screen.getByRole('tab', { name: /members/i }))

    expect(screen.getByText(/no members yet/i)).toBeInTheDocument()
  })

  it('edit mode — clicking Add Member opens the dialog', async () => {
    const user = userEvent.setup()
    vi.mocked(memberService.getMembers).mockResolvedValue([])
    renderForm({ ...mockProjectDetail, members: [] })

    await user.click(screen.getByRole('tab', { name: /members/i }))
    await user.click(screen.getByRole('button', { name: /add member/i }))

    expect(screen.getByRole('dialog', { name: /add member/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/user upn/i)).toBeInTheDocument()
  })

  it('Milestones tab shows no milestones message when empty', async () => {
    const user = userEvent.setup()
    vi.mocked(memberService.getMembers).mockResolvedValue([])
    renderForm(mockProjectDetail)

    await user.click(screen.getByRole('tab', { name: /milestones/i }))

    expect(screen.getByText(/no milestones yet/i)).toBeInTheDocument()
  })

  it('Milestones tab shows milestone rows when project has milestones', async () => {
    const user = userEvent.setup()
    vi.mocked(memberService.getMembers).mockResolvedValue([])
    const projectWithMilestones = {
      ...mockProjectDetail,
      milestones: [
        { id: 1, name: 'M1', status: 'Active', startDate: '2024-01-01', targetEndDate: '2024-06-01' },
      ],
    }
    renderForm(projectWithMilestones)

    await user.click(screen.getByRole('tab', { name: /milestones/i }))

    expect(screen.getByText('M1')).toBeInTheDocument()
  })
})
