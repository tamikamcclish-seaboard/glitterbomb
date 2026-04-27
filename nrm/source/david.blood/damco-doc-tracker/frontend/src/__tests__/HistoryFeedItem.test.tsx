import { render, screen } from '@testing-library/react';
import HistoryFeedItem from '../components/HistoryFeedItem';

describe('HistoryFeedItem', () => {
  const entry = {
    id: 1,
    status: 'Under Review' as const,
    changedBy: 'Alice Smith',
    changedAt: '2026-04-02T14:30:00Z',
    comment: 'Looks good so far',
  };

  it('renders the status change text', () => {
    render(<HistoryFeedItem entry={entry} />);
    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText('Under Review')).toBeInTheDocument();
  });

  it('renders the timestamp', () => {
    render(<HistoryFeedItem entry={entry} />);
    expect(screen.getByText(/Apr 2, 2026/)).toBeInTheDocument();
  });

  it('renders the comment when present', () => {
    render(<HistoryFeedItem entry={entry} />);
    expect(screen.getByText(/Looks good so far/)).toBeInTheDocument();
  });

  it('does not render comment when null', () => {
    render(<HistoryFeedItem entry={{ ...entry, comment: null }} />);
    expect(screen.queryByText(/Looks good/)).not.toBeInTheDocument();
  });
});
