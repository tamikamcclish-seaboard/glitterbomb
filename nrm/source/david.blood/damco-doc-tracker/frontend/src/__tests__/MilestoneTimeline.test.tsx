import { render, screen } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material';
import MilestoneTimeline from '../components/MilestoneTimeline';
import type { StatusHistoryEntry } from '../types/document';

const theme = createTheme();

const history: StatusHistoryEntry[] = [
  { id: 1, status: 'Received', changedBy: 'Alice', changedAt: '2026-04-01T10:00:00Z', comment: null },
  { id: 2, status: 'Under Review', changedBy: 'Bob', changedAt: '2026-04-02T10:00:00Z', comment: null },
];

function renderTimeline(currentStatus = 'Under Review' as const) {
  return render(
    <ThemeProvider theme={theme}>
      <MilestoneTimeline currentStatus={currentStatus} statusHistory={history} />
    </ThemeProvider>
  );
}

describe('MilestoneTimeline', () => {
  it('renders all status labels', () => {
    renderTimeline();
    expect(screen.getByText('Received')).toBeInTheDocument();
    expect(screen.getByText('Under Review')).toBeInTheDocument();
    expect(screen.getByText('Feedback Sent')).toBeInTheDocument();
    expect(screen.getByText('Response Received')).toBeInTheDocument();
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  it('has aria-label on the container', () => {
    renderTimeline();
    expect(screen.getByLabelText('Document status timeline')).toBeInTheDocument();
  });

  it('shows check icon for completed steps', () => {
    renderTimeline();
    // Completed step (Received) should have a CheckCircle SVG
    const container = screen.getByLabelText('Document status timeline');
    const svgs = container.querySelectorAll('svg[data-testid="CheckCircleIcon"]');
    expect(svgs.length).toBeGreaterThanOrEqual(1);
  });

  it('renders dates for completed statuses', () => {
    renderTimeline();
    expect(screen.getByText('Apr 1')).toBeInTheDocument();
  });
});
