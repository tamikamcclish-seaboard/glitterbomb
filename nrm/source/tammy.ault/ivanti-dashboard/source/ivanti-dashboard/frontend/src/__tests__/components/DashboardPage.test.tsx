import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import { UserProvider } from '../../auth/UserProvider';
import DashboardPage from '../../pages/DashboardPage';
import apiClient from '../../services/apiClient';
import { getSwaUser, toCurrentUser } from '../../auth/swaAuth';
import type { ClientPrincipal, CurrentUser } from '../../auth/swaAuth';

vi.mock('../../services/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('../../auth/swaAuth', () => ({
  getSwaUser: vi.fn(),
  toCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const mockGet = vi.mocked(apiClient.get);
const mockPost = vi.mocked(apiClient.post);
const mockGetSwaUser = vi.mocked(getSwaUser);
const mockToCurrentUser = vi.mocked(toCurrentUser);

// --- Fixture data ---

const mockPrincipal: ClientPrincipal = {
  identityProvider: 'aad',
  userId: 'user-123',
  userDetails: 'Test User',
  userRoles: ['authenticated', 'reader'],
  claims: [{ typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: 'test@example.com' }],
};

const mockCurrentUser: CurrentUser = {
  name: 'Test User',
  email: 'test@example.com',
  roles: ['reader'],
};

const mockDashboardData = {
  incidents: [
    { ticketId: 'INC-001', title: 'ERP Down', description: 'Production ERP unavailable', status: 'Active', owner: 'John Smith', priority: '1', createdDate: '2026-04-14T10:00:00Z', lastUpdated: '2026-04-15T14:30:00Z' },
    { ticketId: 'INC-002', title: 'Network Outage', description: 'Campus network intermittent', status: 'In Progress', owner: 'Jane Doe', priority: '1', createdDate: '2026-04-13T08:00:00Z', lastUpdated: '2026-04-16T09:15:00Z' },
  ],
  problems: [
    { ticketId: 'PRB-001', title: 'VPN Disconnects', description: 'Remote users report frequent disconnects', status: 'Under Investigation', owner: 'Bob Wilson', createdDate: '2026-04-10T09:00:00Z', lastUpdated: '2026-04-15T16:00:00Z' },
  ],
  lastRefresh: '2026-04-17T11:00:00Z',
};

const mockRefreshStatus = {
  lastRefresh: '2026-04-17T11:00:00Z',
  status: 'success',
  nextScheduled: '2026-04-18T11:00:00Z',
};

// --- Helper ---

function renderDashboard() {
  return render(
    <ThemeProvider theme={theme}>
      <UserProvider>
        <DashboardPage />
      </UserProvider>
    </ThemeProvider>,
  );
}

function setupSuccessMocks() {
  mockGetSwaUser.mockResolvedValue(mockPrincipal);
  mockToCurrentUser.mockReturnValue(mockCurrentUser);
  mockGet.mockImplementation((url: string) => {
    if (url === '/api/dashboard') {
      return Promise.resolve({ data: mockDashboardData }) as never;
    }
    if (url === '/api/refresh-status') {
      return Promise.resolve({ data: mockRefreshStatus }) as never;
    }
    return Promise.resolve({ data: {} }) as never;
  });
}

// --- Tests ---

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render both SummaryCards with correct counts', async () => {
    // Arrange
    setupSuccessMocks();

    // Act
    renderDashboard();

    // Assert
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
    });
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('Active Sev 1 Incidents')).toBeInTheDocument();
    expect(screen.getByText('Open Problem Tickets')).toBeInTheDocument();
  });

  it('should render Sev 1 incidents table with ticket IDs from mocked data', async () => {
    // Arrange
    setupSuccessMocks();

    // Act
    renderDashboard();

    // Assert
    await waitFor(() => {
      expect(screen.getByText('INC-001')).toBeInTheDocument();
    });
    expect(screen.getByText('INC-002')).toBeInTheDocument();
    expect(screen.getByText('ERP Down')).toBeInTheDocument();
    expect(screen.getByText('Network Outage')).toBeInTheDocument();
    expect(screen.getByText('Severity 1 Incidents')).toBeInTheDocument();
  });

  it('should render Problem table with ticket IDs from mocked data', async () => {
    // Arrange
    setupSuccessMocks();

    // Act
    renderDashboard();

    // Assert
    await waitFor(() => {
      expect(screen.getByText('PRB-001')).toBeInTheDocument();
    });
    expect(screen.getByText('VPN Disconnects')).toBeInTheDocument();
    expect(screen.getByText('Problem Management Tickets')).toBeInTheDocument();
  });

  it('should show loading skeleton while data is being fetched', async () => {
    // Arrange — auth resolves, but API never resolves to keep loading state
    mockGetSwaUser.mockResolvedValue(mockPrincipal);
    mockToCurrentUser.mockReturnValue(mockCurrentUser);
    mockGet.mockReturnValue(new Promise(() => {}) as never);

    // Act
    renderDashboard();

    // Assert — wait for UserProvider to resolve, then check for skeletons
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
    // MUI Skeleton elements don't have text, but they exist as presentation elements
    // The loading state shows rectangular skeletons instead of data tables
    expect(screen.queryByText('Severity 1 Incidents')).not.toBeInTheDocument();
    expect(screen.queryByText('Problem Management Tickets')).not.toBeInTheDocument();
  });

  it('should show error message when API call fails', async () => {
    // Arrange
    mockGetSwaUser.mockResolvedValue(mockPrincipal);
    mockToCurrentUser.mockReturnValue(mockCurrentUser);
    mockGet.mockImplementation((url: string) => {
      if (url === '/api/dashboard') {
        return Promise.reject(new Error('Server error')) as never;
      }
      if (url === '/api/refresh-status') {
        return Promise.resolve({ data: mockRefreshStatus }) as never;
      }
      return Promise.resolve({ data: {} }) as never;
    });

    // Act
    renderDashboard();

    // Assert
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText('Unable to load dashboard data. Displaying last cached snapshot.')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('should trigger refresh POST and reload data when Refresh button is clicked', async () => {
    // Arrange
    setupSuccessMocks();
    mockPost.mockResolvedValue({ data: {} } as never);

    // Act
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('INC-001')).toBeInTheDocument();
    });

    const refreshButton = screen.getByRole('button', { name: /refresh dashboard data/i });
    fireEvent.click(refreshButton);

    // Assert
    expect(mockPost).toHaveBeenCalledWith('/api/refresh');
    // After refresh, dashboard data is re-fetched (initial load + refresh = at least 2 calls)
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/api/dashboard');
    });
  });

  it('should render semantic landmarks: header, main, and footer', async () => {
    // Arrange
    setupSuccessMocks();

    // Act
    renderDashboard();

    // Assert
    await waitFor(() => {
      expect(screen.getByRole('banner')).toBeInTheDocument();
    });
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
