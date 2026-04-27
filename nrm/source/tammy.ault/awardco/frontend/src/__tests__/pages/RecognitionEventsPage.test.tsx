import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import RecognitionEventsPage from '../../pages/RecognitionEventsPage';

vi.mock('../../api/recognitionApi', () => ({
  recognitionApi: {
    list: vi.fn(),
    manualTrigger: vi.fn(),
    upcoming: vi.fn(),
  },
}));

import { recognitionApi } from '../../api/recognitionApi';

const mockPagedResult = {
  items: [
    { id: 1, employeeName: 'Jane Doe', eventType: 'Birthday', eventDate: '2026-04-15', yearsOfService: null, deliveryMethod: 'Email', deliveryStatus: 'Sent', hasMonetaryReward: false, rewardAmount: 0 },
    { id: 2, employeeName: 'John Smith', eventType: 'MilestoneAnniversary', eventDate: '2026-04-16', yearsOfService: 10, deliveryMethod: 'PhysicalCard', deliveryStatus: 'Queued', hasMonetaryReward: true, rewardAmount: 500 },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 25,
};

describe('RecognitionEventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(recognitionApi.list).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<RecognitionEventsPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders events table with data', async () => {
    vi.mocked(recognitionApi.list).mockResolvedValue({ data: mockPagedResult } as any);

    renderWithProviders(<RecognitionEventsPage />);

    await waitFor(() => {
      expect(screen.getByText('Recognition Events')).toBeDefined();
    });

    expect(screen.getByText('Jane Doe')).toBeDefined();
    expect(screen.getByText('John Smith')).toBeDefined();
    expect(screen.getByText('$500')).toBeDefined();
    expect(screen.getByText('Manual Trigger')).toBeDefined();
  });

  it('shows empty state when no events', async () => {
    vi.mocked(recognitionApi.list).mockResolvedValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 25 },
    } as any);

    renderWithProviders(<RecognitionEventsPage />);

    await waitFor(() => {
      expect(screen.getByText('No recognition events found')).toBeDefined();
    });
  });

  it('shows error when API fails', async () => {
    vi.mocked(recognitionApi.list).mockRejectedValue(new Error('fail'));

    renderWithProviders(<RecognitionEventsPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load events')).toBeDefined();
    });
  });
});
