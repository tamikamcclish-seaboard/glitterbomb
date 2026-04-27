import { render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import DocumentDetailPage from '../pages/DocumentDetailPage';

const theme = createTheme();

const { mockDoc } = vi.hoisted(() => {
  const mockDoc = {
    id: 1, name: 'Test Doc', documentType: 'Policy', dateReceived: '2026-04-01',
    notes: 'Some notes', currentStatus: 'Under Review', createdAt: '2026-04-01T10:00:00Z',
    createdBy: 'alice@test.com', updatedAt: '2026-04-02T14:00:00Z',
    statusHistory: [
      { id: 1, status: 'Received', changedBy: 'Alice', changedAt: '2026-04-01T10:00:00Z', comment: null },
      { id: 2, status: 'Under Review', changedBy: 'Bob', changedAt: '2026-04-02T10:00:00Z', comment: 'Reviewing now' },
    ],
    comments: [
      { id: 1, body: 'Looks good', authorName: 'Jane Doe', authorEmail: 'jane@test.com', createdAt: '2026-04-02T15:00:00Z' },
    ],
  };
  return { mockDoc };
});

vi.mock('../auth/UserProvider', () => ({
  useCurrentUser: () => ({ displayName: 'Test User', email: 'test@example.com', initials: 'TU' }),
}));

vi.mock('../auth/AuthorizationContext', () => ({
  useAuthorizationContext: () => ({ permissions: ['read', 'update-status', 'comment'], loading: false }),
}));

vi.mock('../services/documentService', () => ({
  getDocument: vi.fn().mockResolvedValue(mockDoc),
  updateStatus: vi.fn().mockResolvedValue(mockDoc),
}));

vi.mock('../services/commentService', () => ({
  addComment: vi.fn().mockResolvedValue({ id: 2, body: 'New comment', authorName: 'Test', authorEmail: 'test@test.com', createdAt: '2026-04-03T10:00:00Z' }),
}));

function renderPage() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/documents/1']}>
        <Routes>
          <Route path="/documents/:id" element={<DocumentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('DocumentDetailPage', () => {
  it('renders document name and type', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Test Doc')).toBeInTheDocument();
    });
    expect(screen.getByText('Policy')).toBeInTheDocument();
  });

  it('renders notes', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Some notes')).toBeInTheDocument();
    });
  });

  it('renders milestone timeline with aria-label', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Document status timeline')).toBeInTheDocument();
    });
  });

  it('renders status history entries', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/Reviewing now/)).toBeInTheDocument();
    });
  });

  it('renders comments', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Looks good')).toBeInTheDocument();
    });
  });

  it('shows Update Status button for authorized user', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Update Status')).toBeInTheDocument();
    });
  });

  it('renders back navigation', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
    });
  });
});
