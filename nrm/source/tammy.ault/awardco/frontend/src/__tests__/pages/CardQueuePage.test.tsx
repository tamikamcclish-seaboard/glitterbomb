import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import CardQueuePage from '../../pages/CardQueuePage';

vi.mock('../../api/cardApi', () => ({
  cardApi: {
    queue: vi.fn(),
    batchPrint: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

import { cardApi } from '../../api/cardApi';

const mockCards = {
  items: [
    { id: 1, employeeName: 'Carlos Ramirez', eventType: 'Birthday', eventDate: '2026-04-12', cardStatus: 'Queued', queuedAt: '2026-04-10' },
    { id: 2, employeeName: 'Diana Lee', eventType: 'MilestoneAnniversary', eventDate: '2026-04-14', cardStatus: 'Generated', queuedAt: '2026-04-09' },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 25,
};

describe('CardQueuePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(cardApi.queue).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<CardQueuePage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders card queue table with data', async () => {
    vi.mocked(cardApi.queue).mockResolvedValue({ data: mockCards } as any);

    renderWithProviders(<CardQueuePage />);

    await waitFor(() => {
      expect(screen.getByText('Physical Card Queue')).toBeDefined();
    });

    expect(screen.getByText('Carlos Ramirez')).toBeDefined();
    expect(screen.getByText('Diana Lee')).toBeDefined();
    expect(screen.getByText('Batch Generate')).toBeDefined();
  });

  it('shows empty state when no cards', async () => {
    vi.mocked(cardApi.queue).mockResolvedValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 25 },
    } as any);

    renderWithProviders(<CardQueuePage />);

    await waitFor(() => {
      expect(screen.getByText('No cards in queue')).toBeDefined();
    });
  });

  it('shows error when API fails', async () => {
    vi.mocked(cardApi.queue).mockRejectedValue(new Error('fail'));

    renderWithProviders(<CardQueuePage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load card queue')).toBeDefined();
    });
  });
});
