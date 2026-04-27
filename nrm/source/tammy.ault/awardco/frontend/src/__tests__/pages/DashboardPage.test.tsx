import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import DashboardPage from '../../pages/DashboardPage';

vi.mock('../../api/reportApi', () => ({
  reportApi: {
    metrics: vi.fn(),
  },
}));
vi.mock('../../api/budgetApi', () => ({
  budgetApi: {
    summary: vi.fn(),
  },
}));
vi.mock('../../api/configApi', () => ({
  configApi: {
    integrationStatus: vi.fn(),
  },
}));

import { reportApi } from '../../api/reportApi';
import { budgetApi } from '../../api/budgetApi';
import { configApi } from '../../api/configApi';

const mockMetrics = {
  eventsPerMonth: 12,
  selectionBreakdown: [],
  budgetUtilizationPercent: 68.5,
  costPerEvent: 45.00,
  claimRatePercent: 82.3,
};

const mockBudgetSummary = {
  totalBudget: 70000,
  totalSpent: 47950,
  totalRemaining: 22050,
  overallUtilization: 68.5,
  budgets: [
    { id: 1, costCenter: 'Animal Ops', fiscalYear: 2026, annualBudget: 31500, spentToDate: 22000, remainingBudget: 9500, utilizationPercent: 69.8, isActive: true },
    { id: 2, costCenter: 'Plant Ops', fiscalYear: 2026, annualBudget: 31500, spentToDate: 21950, remainingBudget: 9550, utilizationPercent: 69.7, isActive: true },
  ],
};

const mockIntegration = {
  adpSync: { status: 'Healthy', lastRunTime: '2026-04-10T02:00:00Z', recordsProcessed: 450, errorCountLast24H: 0, lastError: null },
  emailDelivery: { status: 'Healthy', lastRunTime: '2026-04-10T06:00:00Z', recordsProcessed: 12, errorCountLast24H: 0, lastError: null },
  payrollExport: { status: 'Warning', lastRunTime: '2026-04-03T08:00:00Z', recordsProcessed: 25, errorCountLast24H: 1, lastError: 'Timeout' },
  managerNotifications: { status: 'Healthy', lastRunTime: '2026-04-09T07:00:00Z', recordsProcessed: 8, errorCountLast24H: 0, lastError: null },
};

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(reportApi.metrics).mockReturnValue(new Promise(() => {}));
    vi.mocked(budgetApi.summary).mockReturnValue(new Promise(() => {}));
    vi.mocked(configApi.integrationStatus).mockReturnValue(new Promise(() => {}));

    renderWithProviders(<DashboardPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders dashboard with metrics and budget data', async () => {
    vi.mocked(reportApi.metrics).mockResolvedValue({ data: mockMetrics } as any);
    vi.mocked(budgetApi.summary).mockResolvedValue({ data: mockBudgetSummary } as any);
    vi.mocked(configApi.integrationStatus).mockResolvedValue({ data: mockIntegration } as any);

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('HR Dashboard')).toBeDefined();
    });

    expect(screen.getByText('Events / Month')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('Claim Rate')).toBeDefined();
    expect(screen.getByText('82.3%')).toBeDefined();
    expect(screen.getByText('Budget by Cost Center')).toBeDefined();
    expect(screen.getByText('Animal Ops')).toBeDefined();
    expect(screen.getByText('Plant Ops')).toBeDefined();
    expect(screen.getByText('Integration Health')).toBeDefined();
  });

  it('shows error alert when API fails', async () => {
    vi.mocked(reportApi.metrics).mockRejectedValue(new Error('fail'));
    vi.mocked(budgetApi.summary).mockRejectedValue(new Error('fail'));
    vi.mocked(configApi.integrationStatus).mockRejectedValue(new Error('fail'));

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load dashboard data')).toBeDefined();
    });
  });
});
