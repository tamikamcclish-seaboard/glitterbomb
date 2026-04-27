import { render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import DashboardPage from '../pages/DashboardPage';

const theme = createTheme();

vi.mock('../auth/UserProvider', () => ({
  useCurrentUser: () => ({ displayName: 'Test User', email: 'test@example.com', initials: 'TU' }),
  UserProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../auth/AuthorizationContext', () => ({
  useAuthorizationContext: () => ({ permissions: ['read', 'create'], loading: false }),
  AuthorizationProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../services/documentService', () => ({
  getDocuments: vi.fn().mockResolvedValue([
    { id: 1, name: 'Doc A', documentType: 'Policy', currentStatus: 'Received', updatedAt: '2026-04-01T10:00:00Z' },
    { id: 2, name: 'Doc B', documentType: 'Requirement', currentStatus: 'Feedback Sent', updatedAt: '2026-04-02T10:00:00Z' },
  ]),
}));

vi.mock('../services/notificationService', () => ({
  getAgingNotifications: vi.fn().mockResolvedValue({ agingCount: 2, thresholdDays: 2, agingDocuments: [] }),
}));

function renderPage() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('DashboardPage', () => {
  it('renders the page title', () => {
    renderPage();
    expect(screen.getByText('Documents')).toBeInTheDocument();
  });

  it('renders Add Document button for authorized user', () => {
    renderPage();
    expect(screen.getByText('Add Document')).toBeInTheDocument();
  });

  it('renders documents in the table', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Doc A')).toBeInTheDocument();
      expect(screen.getByText('Doc B')).toBeInTheDocument();
    });
  });

  it('shows notification banner when aging docs exist', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});
