import { render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';
import ReportsPage from '../pages/ReportsPage';

const theme = createTheme();

vi.mock('../services/reportService', () => ({
  getReportMetrics: vi.fn().mockResolvedValue({
    avgResponseTimeDays: 3.2,
    totalDocuments: 12,
    agingDocumentCount: 2,
    statusBreakdown: [
      { status: 'Received', count: 4 },
      { status: 'Under Review', count: 3 },
      { status: 'Feedback Sent', count: 2 },
      { status: 'Response Received', count: 1 },
      { status: 'Closed', count: 2 },
    ],
    agingDocuments: [
      { id: 5, name: 'Aging Doc', documentType: 'Requirement', currentStatus: 'Feedback Sent', daysAging: 5 },
    ],
  }),
}));

function renderPage() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('ReportsPage', () => {
  it('renders the page title', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Reports')).toBeInTheDocument();
    });
  });

  it('renders metric cards', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('3.2 days')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Avg Response Time')).toBeInTheDocument();
      expect(screen.getByText('Total Documents')).toBeInTheDocument();
      expect(screen.getByText('Past threshold')).toBeInTheDocument();
    });
  });

  it('renders status breakdown bars', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Received')).toBeInTheDocument();
      expect(screen.getByText('Closed')).toBeInTheDocument();
    });
  });

  it('renders aging documents table', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Aging Doc')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });
});
