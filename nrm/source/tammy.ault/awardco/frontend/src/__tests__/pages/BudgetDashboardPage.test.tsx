import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import BudgetDashboardPage from '../../pages/BudgetDashboardPage';

vi.mock('../../api/budgetApi', () => ({
  budgetApi: {
    summary: vi.fn(),
    list: vi.fn(),
  },
}));

import { budgetApi } from '../../api/budgetApi';

const mockBudgets = [
  { id: 1, costCenter: 'Animal Ops', fiscalYear: 2026, annualBudget: 31500, spentToDate: 22000, remainingBudget: 9500, utilizationPercent: 69.8, isActive: true },
  { id: 2, costCenter: 'Plant Ops', fiscalYear: 2026, annualBudget: 31500, spentToDate: 21950, remainingBudget: 9550, utilizationPercent: 69.7, isActive: true },
  { id: 3, costCenter: 'KC', fiscalYear: 2026, annualBudget: 7000, spentToDate: 4000, remainingBudget: 3000, utilizationPercent: 57.1, isActive: true },
];

const mockSummary = {
  totalBudget: 70000,
  totalSpent: 47950,
  totalRemaining: 22050,
  overallUtilization: 68.5,
  budgets: mockBudgets,
};

describe('BudgetDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(budgetApi.summary).mockReturnValue(new Promise(() => {}));
    vi.mocked(budgetApi.list).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<BudgetDashboardPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders budget dashboard with cost centers', async () => {
    vi.mocked(budgetApi.summary).mockResolvedValue({ data: mockSummary } as any);
    vi.mocked(budgetApi.list).mockResolvedValue({ data: mockBudgets } as any);

    renderWithProviders(<BudgetDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Budget Dashboard')).toBeDefined();
    });

    expect(screen.getByText('Total Budget')).toBeDefined();
    expect(screen.getByText('Total Spent')).toBeDefined();
    expect(screen.getByText('Cost Center Breakdown')).toBeDefined();
    // Cost centers appear in both cards and summary table
    expect(screen.getAllByText('Animal Ops').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Plant Ops').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('KC').length).toBeGreaterThanOrEqual(1);
  });

  it('shows error when API fails', async () => {
    vi.mocked(budgetApi.summary).mockRejectedValue(new Error('fail'));
    vi.mocked(budgetApi.list).mockRejectedValue(new Error('fail'));

    renderWithProviders(<BudgetDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load budget data')).toBeDefined();
    });
  });
});
