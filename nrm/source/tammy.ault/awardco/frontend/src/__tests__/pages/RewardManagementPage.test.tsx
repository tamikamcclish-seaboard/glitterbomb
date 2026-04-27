import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import RewardManagementPage from '../../pages/RewardManagementPage';

vi.mock('../../api/rewardApi', () => ({
  rewardApi: {
    list: vi.fn(),
    getSchedule: vi.fn(),
  },
}));

import { rewardApi } from '../../api/rewardApi';

const mockRewards = {
  items: [
    { id: 1, employeeId: 10, employeeName: 'Alice Brown', adpEmployeeId: 'ADP001', fileNumber: 'F001', monetaryAmount: 250, giftType: 'GiftCard', giftDetails: null, costCenter: 'Animal Ops', payGroup: 'Weekly', status: 'Selected', selectedAt: '2026-04-01' },
    { id: 2, employeeId: 11, employeeName: 'Bob Green', adpEmployeeId: 'ADP002', fileNumber: 'F002', monetaryAmount: 500, giftType: null, giftDetails: null, costCenter: 'Plant Ops', payGroup: 'Weekly', status: 'Pending', selectedAt: null },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 25,
};

const mockSchedule = [
  { id: 1, milestoneYear: 5, rewardAmount: 250, isActive: true },
  { id: 2, milestoneYear: 10, rewardAmount: 500, isActive: true },
  { id: 3, milestoneYear: 15, rewardAmount: 750, isActive: true },
];

describe('RewardManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(rewardApi.list).mockReturnValue(new Promise(() => {}));
    vi.mocked(rewardApi.getSchedule).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<RewardManagementPage />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders reward transactions table', async () => {
    vi.mocked(rewardApi.list).mockResolvedValue({ data: mockRewards } as any);
    vi.mocked(rewardApi.getSchedule).mockResolvedValue({ data: mockSchedule } as any);

    renderWithProviders(<RewardManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('Reward Management')).toBeDefined();
    });

    expect(screen.getByText('Alice Brown')).toBeDefined();
    expect(screen.getByText('Bob Green')).toBeDefined();
    expect(screen.getByText('$250')).toBeDefined();
    expect(screen.getByText('$500')).toBeDefined();
  });

  it('shows empty state when no rewards', async () => {
    vi.mocked(rewardApi.list).mockResolvedValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 25 },
    } as any);
    vi.mocked(rewardApi.getSchedule).mockResolvedValue({ data: [] } as any);

    renderWithProviders(<RewardManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('No reward transactions')).toBeDefined();
    });
  });

  it('shows error when API fails', async () => {
    vi.mocked(rewardApi.list).mockRejectedValue(new Error('fail'));
    vi.mocked(rewardApi.getSchedule).mockRejectedValue(new Error('fail'));

    renderWithProviders(<RewardManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load rewards')).toBeDefined();
    });
  });
});
