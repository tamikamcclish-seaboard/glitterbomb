import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import SummaryCard from '../../components/SummaryCard';

function renderCard(props: { icon: string; count: number; label: string }) {
  return render(
    <ThemeProvider theme={theme}>
      <SummaryCard {...props} />
    </ThemeProvider>,
  );
}

describe('SummaryCard', () => {
  it('renders icon, count, and label', () => {
    renderCard({ icon: '🔥', count: 42, label: 'Open Incidents' });
    expect(screen.getByText('🔥')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Open Incidents')).toBeInTheDocument();
  });

  it('renders correct count value', () => {
    renderCard({ icon: '⚙️', count: 0, label: 'Problems' });
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Problems')).toBeInTheDocument();
  });

  it('renders a different count accurately', () => {
    renderCard({ icon: '📊', count: 1234, label: 'Total Tickets' });
    expect(screen.getByText('1234')).toBeInTheDocument();
    expect(screen.getByText('Total Tickets')).toBeInTheDocument();
  });
});
