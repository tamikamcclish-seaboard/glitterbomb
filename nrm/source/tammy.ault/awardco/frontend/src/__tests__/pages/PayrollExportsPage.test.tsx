import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import PayrollExportsPage from '../../pages/PayrollExportsPage';

vi.mock('../../api/payrollApi', () => ({
  payrollApi: {
    list: vi.fn(),
    triggerExport: vi.fn(),
    download: vi.fn(),
  },
}));

import { payrollApi } from '../../api/payrollApi';

const mockExports = {
  items: [
    { id: 1, targetSystem: 'ADP', exportMethod: 'API', status: 'Completed', transactionCount: 15, totalAmount: 3750, completedAt: '2026-04-08T14:00:00Z' },
    { id: 2, targetSystem: 'UKG', exportMethod: 'CSV', status: 'InProgress', transactionCount: 8, totalAmount: 2000, completedAt: null },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 25,
};

describe('PayrollExportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(payrollApi.list).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<PayrollExportsPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders export history table', async () => {
    vi.mocked(payrollApi.list).mockResolvedValue({ data: mockExports } as any);

    renderWithProviders(<PayrollExportsPage />);

    await waitFor(() => {
      expect(screen.getByText('Payroll Exports')).toBeDefined();
    });

    expect(screen.getByText('ADP')).toBeDefined();
    expect(screen.getByText('UKG')).toBeDefined();
    expect(screen.getByText('New Export')).toBeDefined();
  });

  it('shows empty state when no exports', async () => {
    vi.mocked(payrollApi.list).mockResolvedValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 25 },
    } as any);

    renderWithProviders(<PayrollExportsPage />);

    await waitFor(() => {
      expect(screen.getByText('No exports yet')).toBeDefined();
    });
  });

  it('shows error when API fails', async () => {
    vi.mocked(payrollApi.list).mockRejectedValue(new Error('fail'));

    renderWithProviders(<PayrollExportsPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load exports')).toBeDefined();
    });
  });
});
