import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import type { StarLogUser } from '../../../auth/swaAuth';
import type { TimeEntry } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useTimeEntry', () => ({
  useTimeEntry: vi.fn(),
  useUpsertTimeEntry: vi.fn(),
  useSubmitTimeEntry: vi.fn(),
  usePrepopulate: vi.fn(),
}));

vi.mock('../../../api/hooks/useProjects', () => ({
  useProjects: vi.fn(),
}));

vi.mock('../../../api/hooks/useTasks', () => ({
  useTasks: vi.fn(),
}));

// Mock toast
vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { useTimeEntry, useUpsertTimeEntry, useSubmitTimeEntry, usePrepopulate } from '../../../api/hooks/useTimeEntry';
import { useProjects } from '../../../api/hooks/useProjects';
import { useTasks } from '../../../api/hooks/useTasks';

const mockUseTimeEntry = vi.mocked(useTimeEntry);
const mockUseUpsertTimeEntry = vi.mocked(useUpsertTimeEntry);
const mockUseSubmitTimeEntry = vi.mocked(useSubmitTimeEntry);
const mockUsePrepopulate = vi.mocked(usePrepopulate);
const mockUseProjects = vi.mocked(useProjects);
const mockUseTasks = vi.mocked(useTasks);

import { TimeEntryPage } from '../../../components/time-entry/TimeEntryPage';

const mockUser: StarLogUser = {
  displayName: 'Jane Smith',
  email: 'jane@test.com',
  userId: 'user-1',
  role: 'Resource',
  initials: 'JS',
};

const authValue: AuthContextValue = {
  user: mockUser,
  isAuthenticated: true,
  isLoading: false,
};

const mockEntry: TimeEntry = {
  id: 1,
  userId: 1,
  weekStartDate: '2026-03-16',
  status: 'Draft',
  totalHours: 40,
  lines: [
    {
      id: 1,
      taskItemId: 1,
      monday: 8,
      tuesday: 8,
      wednesday: 8,
      thursday: 8,
      friday: 8,
      notes: null,
    },
  ],
  createdAt: '',
  updatedAt: '',
};

function setupDefaultMocks(entryOverrides?: Partial<{ data: TimeEntry | null; isLoading: boolean; error: string | null }>) {
  mockUseTimeEntry.mockReturnValue({
    data: entryOverrides?.data ?? mockEntry,
    isLoading: entryOverrides?.isLoading ?? false,
    error: entryOverrides?.error ?? null,
    refetch: vi.fn(),
  });

  mockUseUpsertTimeEntry.mockReturnValue({
    upsert: vi.fn().mockResolvedValue(mockEntry),
    isLoading: false,
    error: null,
  });

  mockUseSubmitTimeEntry.mockReturnValue({
    submit: vi.fn().mockResolvedValue({ ...mockEntry, status: 'Submitted' }),
    isLoading: false,
    error: null,
  });

  mockUsePrepopulate.mockReturnValue({
    data: null,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  });

  mockUseProjects.mockReturnValue({
    data: [{ id: 1, name: 'StarLog', isActive: true, allocatedHours: null, actualHours: 0, remainingHours: null, createdAt: '', updatedAt: '' }],
    isLoading: false,
    error: null,
  } as ReturnType<typeof useProjects>);

  mockUseTasks.mockReturnValue({
    data: [
      { id: 1, name: 'Development', projectId: 1, category: 'Project', isActive: true, createdAt: '', updatedAt: '' },
    ],
    isLoading: false,
    error: null,
  } as ReturnType<typeof useTasks>);
}

function renderPage() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <TimeEntryPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('TimeEntryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders time entry page with grid', () => {
    setupDefaultMocks();
    renderPage();

    expect(screen.getByText('Time Entry')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows loading skeleton when entry is loading', () => {
    setupDefaultMocks({ isLoading: true, data: null });
    renderPage();

    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('shows error alert on error', () => {
    setupDefaultMocks({ error: 'Server error', data: null });
    renderPage();

    expect(screen.getByText('Server error')).toBeInTheDocument();
  });

  it('shows submit button for Draft entries', () => {
    setupDefaultMocks();
    renderPage();

    expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
  });

  it('does not show submit button for Submitted entries', () => {
    const submittedEntry = { ...mockEntry, status: 'Submitted' as const };
    setupDefaultMocks({ data: submittedEntry });
    renderPage();

    expect(screen.queryByRole('button', { name: /^submit$/i })).not.toBeInTheDocument();
  });

  it('submit button opens confirmation dialog', () => {
    setupDefaultMocks();
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    expect(screen.getByText('Submit Time Entry?')).toBeInTheDocument();
  });

  it('shows read-only banner for Approved entries', () => {
    const approvedEntry = { ...mockEntry, status: 'Approved' as const };
    setupDefaultMocks({ data: approvedEntry });
    renderPage();

    expect(screen.getByText(/has been Approved and cannot be edited/)).toBeInTheDocument();
  });

  it('shows user display name and role', () => {
    setupDefaultMocks();
    renderPage();

    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('Resource')).toBeInTheDocument();
  });

  it('shows save draft button for Draft entries', () => {
    setupDefaultMocks();
    renderPage();

    expect(screen.getByRole('button', { name: /save draft/i })).toBeInTheDocument();
  });
});
