import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import ManagerCalendarPage from '../../pages/ManagerCalendarPage';

vi.mock('../../api/recognitionApi', () => ({
  recognitionApi: {
    upcoming: vi.fn(),
  },
}));

import { recognitionApi } from '../../api/recognitionApi';

const mockEvents = [
  { id: 1, employeeName: 'Sara Johnson', eventType: 'Birthday', eventDate: '2026-04-20', yearsOfService: null, deliveryMethod: 'Email', deliveryStatus: 'Pending', hasMonetaryReward: false, rewardAmount: 0 },
  { id: 2, employeeName: 'Mike Chen', eventType: 'MilestoneAnniversary', eventDate: '2026-05-05', yearsOfService: 10, deliveryMethod: 'PhysicalCard', deliveryStatus: 'Pending', hasMonetaryReward: true, rewardAmount: 500 },
];

describe('ManagerCalendarPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(recognitionApi.upcoming).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ManagerCalendarPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders upcoming events grouped by month', async () => {
    vi.mocked(recognitionApi.upcoming).mockResolvedValue({ data: mockEvents } as any);

    renderWithProviders(<ManagerCalendarPage />);

    await waitFor(() => {
      expect(screen.getByText('Upcoming Events')).toBeDefined();
    });

    expect(screen.getByText('Sara Johnson')).toBeDefined();
    expect(screen.getByText('Mike Chen')).toBeDefined();
    expect(screen.getByText('10 years')).toBeDefined();
  });

  it('shows empty state when no events', async () => {
    vi.mocked(recognitionApi.upcoming).mockResolvedValue({ data: [] } as any);

    renderWithProviders(<ManagerCalendarPage />);

    await waitFor(() => {
      expect(screen.getByText('No upcoming events in the next 90 days')).toBeDefined();
    });
  });

  it('shows error when API fails', async () => {
    vi.mocked(recognitionApi.upcoming).mockRejectedValue(new Error('fail'));

    renderWithProviders(<ManagerCalendarPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load upcoming events')).toBeDefined();
    });
  });
});
