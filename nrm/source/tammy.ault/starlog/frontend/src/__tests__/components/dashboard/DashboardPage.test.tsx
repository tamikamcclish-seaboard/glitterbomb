import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import type { StarLogUser } from '../../../auth/swaAuth';
import type { PersonalDashboardResponse } from '../../../types';

// Recharts ResponsiveContainer requires ResizeObserver
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// Mock all required hooks
vi.mock('../../../api/hooks/useDashboard', () => ({
  useDashboard: vi.fn(),
}));

import { useDashboard } from '../../../api/hooks/useDashboard';
const mockUseDashboard = vi.mocked(useDashboard);

// Must import DashboardPage after mocking
import { DashboardPage } from '../../../components/dashboard/DashboardPage';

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

function renderDashboard() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const mockDashboardData: PersonalDashboardResponse = {
  currentWeekHours: 40,
  standardHours: 40,
  isOverThreshold: false,
  status: 'Draft',
  weekStartDate: '2026-03-23',
  breakdownByProject: [
    { name: 'StarLog', hours: 32, percentage: 80 },
  ],
  breakdownByCategory: [
    { name: 'PTO', hours: 8, percentage: 20 },
  ],
  monthlyTrend: [
    { weekStartDate: '2026-03-02', totalHours: 38, status: 'Approved' },
    { weekStartDate: '2026-03-09', totalHours: 42, status: 'Approved' },
    { weekStartDate: '2026-03-16', totalHours: 40, status: 'Draft' },
  ],
};

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading skeleton initially', () => {
    mockUseDashboard.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    // LoadingSkeleton renders MUI Skeleton components
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders metric cards with data', () => {
    mockUseDashboard.mockReturnValue({
      data: mockDashboardData,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    // Hours This Week metric card
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('Hours This Week')).toBeInTheDocument();

    // Enter Time button
    expect(screen.getByText('Enter Time')).toBeInTheDocument();
  });

  it('shows greeting with user first name', () => {
    mockUseDashboard.mockReturnValue({
      data: mockDashboardData,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(screen.getByText(/Good morning, Jane!/)).toBeInTheDocument();
  });

  it('shows error alert with retry button on error', () => {
    mockUseDashboard.mockReturnValue({
      data: null,
      isLoading: false,
      error: 'Network error',
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('shows empty state when data is null after loading', () => {
    mockUseDashboard.mockReturnValue({
      data: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(screen.getByText('No Dashboard Data')).toBeInTheDocument();
    expect(screen.getByText('Enter Time')).toBeInTheDocument();
  });
});
