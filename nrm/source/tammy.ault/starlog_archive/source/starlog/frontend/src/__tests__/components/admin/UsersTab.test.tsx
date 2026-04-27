import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { User } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useAdminUsers', () => ({
  useAdminUsers: vi.fn(),
  useUpdateUserRole: vi.fn(),
  useSyncUsers: vi.fn(),
}));

vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import {
  useAdminUsers,
  useUpdateUserRole,
  useSyncUsers,
} from '../../../api/hooks/useAdminUsers';

const mockUseAdminUsers = vi.mocked(useAdminUsers);
const mockUseUpdateUserRole = vi.mocked(useUpdateUserRole);
const mockUseSyncUsers = vi.mocked(useSyncUsers);

import { UsersTab } from '../../../components/admin/UsersTab';

const mockUsers: User[] = [
  {
    id: 1,
    entraObjectId: 'obj-1',
    email: 'alice@test.com',
    displayName: 'Alice Johnson',
    resourceType: 'FTE',
    role: 'Resource',
    managerId: 10,
    managerName: 'Bob Manager',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 2,
    entraObjectId: 'obj-2',
    email: 'charlie@test.com',
    displayName: 'Charlie Brown',
    resourceType: 'CNTR',
    role: 'Manager',
    managerId: null,
    managerName: null,
    isActive: true,
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-10T00:00:00Z',
  },
  {
    id: 3,
    entraObjectId: 'obj-3',
    email: 'dana@test.com',
    displayName: 'Dana White',
    resourceType: 'FTE',
    role: 'Admin',
    managerId: null,
    managerName: null,
    isActive: false,
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-05T00:00:00Z',
  },
];

function setupMocks(overrides?: { isLoading?: boolean; users?: User[] }) {
  mockUseAdminUsers.mockReturnValue({
    data: overrides?.users ?? mockUsers,
    isLoading: overrides?.isLoading ?? false,
    error: null,
    refetch: vi.fn(),
  });

  mockUseUpdateUserRole.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });

  mockUseSyncUsers.mockReturnValue({
    sync: vi.fn().mockResolvedValue({
      created: 1,
      updated: 2,
      deactivated: 0,
      total: 3,
      errors: [],
      syncedAt: '2026-03-25T12:00:00Z',
    }),
    isLoading: false,
    error: null,
  });
}

describe('UsersTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders user list with display names', () => {
    render(<UsersTab />);
    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    expect(screen.getByText('Charlie Brown')).toBeInTheDocument();
    expect(screen.getByText('Dana White')).toBeInTheDocument();
  });

  it('renders user emails', () => {
    render(<UsersTab />);
    expect(screen.getByText('alice@test.com')).toBeInTheDocument();
    expect(screen.getByText('charlie@test.com')).toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(<UsersTab />);
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading', () => {
    setupMocks({ isLoading: true });
    render(<UsersTab />);
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders AD Sync button', () => {
    render(<UsersTab />);
    expect(screen.getByRole('button', { name: /Sync from AD/i })).toBeInTheDocument();
  });

  it('renders role dropdown for each user', () => {
    render(<UsersTab />);
    expect(screen.getByLabelText('Role for Alice Johnson')).toBeInTheDocument();
    expect(screen.getByLabelText('Role for Charlie Brown')).toBeInTheDocument();
    expect(screen.getByLabelText('Role for Dana White')).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<UsersTab />);
    expect(screen.getByLabelText('Search users')).toBeInTheDocument();
  });

  it('renders with empty user list', () => {
    setupMocks({ users: [] });
    render(<UsersTab />);
    expect(screen.getByRole('button', { name: /Sync from AD/i })).toBeInTheDocument();
  });
});
