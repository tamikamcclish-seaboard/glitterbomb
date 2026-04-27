import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import RewardClaimPage from '../../pages/RewardClaimPage';

vi.mock('../../api/rewardApi', () => ({
  rewardApi: {
    getClaim: vi.fn(),
    submitClaim: vi.fn(),
  },
}));

import { rewardApi } from '../../api/rewardApi';

const mockClaim = {
  id: 1,
  employeeName: 'Maria Garcia',
  eventType: 'MilestoneAnniversary',
  eventDate: '2026-04-10',
  yearsOfService: 10,
  monetaryAmount: 500,
  status: 'Pending',
  tokenExpiresAt: '2026-05-10T00:00:00Z',
};

describe('RewardClaimPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows error for missing token', async () => {
    renderWithProviders(<RewardClaimPage />, { route: '/claim' });

    await waitFor(() => {
      expect(screen.getByText('Invalid or missing claim token')).toBeDefined();
    });
  });

  it('renders claim details when token is valid', async () => {
    vi.mocked(rewardApi.getClaim).mockResolvedValue({ data: mockClaim } as any);

    renderWithProviders(<RewardClaimPage />, { route: '/claim?token=abc123' });

    await waitFor(() => {
      expect(screen.getByText(/Congratulations.*Maria Garcia/)).toBeDefined();
    });

    expect(screen.getByText('$500')).toBeDefined();
    expect(screen.getByText('10 years of service')).toBeDefined();
    expect(screen.getByText('Claim Your Reward')).toBeDefined();
  });

  it('shows error for invalid/expired token', async () => {
    vi.mocked(rewardApi.getClaim).mockRejectedValue(new Error('expired'));

    renderWithProviders(<RewardClaimPage />, { route: '/claim?token=expired123' });

    await waitFor(() => {
      expect(screen.getByText('This reward link is invalid or has expired')).toBeDefined();
    });
  });
});
