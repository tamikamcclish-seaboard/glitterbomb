import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import ReportsPage from '../../pages/ReportsPage';

vi.mock('../../api/reportApi', () => ({
  reportApi: {
    operational: vi.fn(),
    financial: vi.fn(),
    metrics: vi.fn(),
    exportReport: vi.fn(),
  },
}));

import { reportApi } from '../../api/reportApi';

const mockMetrics = {
  eventsPerMonth: 14,
  selectionBreakdown: [{ giftType: 'GiftCard', count: 8, totalAmount: 2000 }],
  budgetUtilizationPercent: 72.5,
  costPerEvent: 55,
  claimRatePercent: 85.0,
};

const mockOperational = {
  upcomingEventsCount: 6,
  eventsByType: [
    { eventType: 'Birthday', count: 4 },
    { eventType: 'MilestoneAnniversary', count: 2 },
  ],
  rewardSelections: [],
  integrationStatus: {},
};

const mockFinancial = {
  budgetUtilization: [
    { costCenter: 'Animal Ops', budget: 31500, spent: 22000, utilization: 69.8 },
    { costCenter: 'Plant Ops', budget: 31500, spent: 21950, utilization: 69.7 },
  ],
  spendingTrend: [],
  avgRewardByMilestone: [],
};

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(reportApi.operational).mockReturnValue(new Promise(() => {}));
    vi.mocked(reportApi.financial).mockReturnValue(new Promise(() => {}));
    vi.mocked(reportApi.metrics).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ReportsPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders reports page with metrics tab', async () => {
    vi.mocked(reportApi.operational).mockResolvedValue({ data: mockOperational } as any);
    vi.mocked(reportApi.financial).mockResolvedValue({ data: mockFinancial } as any);
    vi.mocked(reportApi.metrics).mockResolvedValue({ data: mockMetrics } as any);

    renderWithProviders(<ReportsPage />);

    await waitFor(() => {
      expect(screen.getByText('Reports')).toBeDefined();
    });

    expect(screen.getByText('Metrics')).toBeDefined();
    expect(screen.getByText('Operational')).toBeDefined();
    expect(screen.getByText('Financial')).toBeDefined();
    expect(screen.getByText('Events This Period')).toBeDefined();
    expect(screen.getByText('14')).toBeDefined();
    expect(screen.getByText('Export CSV')).toBeDefined();
  });

  it('shows error when API fails', async () => {
    vi.mocked(reportApi.operational).mockRejectedValue(new Error('fail'));
    vi.mocked(reportApi.financial).mockRejectedValue(new Error('fail'));
    vi.mocked(reportApi.metrics).mockRejectedValue(new Error('fail'));

    renderWithProviders(<ReportsPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load reports')).toBeDefined();
    });
  });
});
