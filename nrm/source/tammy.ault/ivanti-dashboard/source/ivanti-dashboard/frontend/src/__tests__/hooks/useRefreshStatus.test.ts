import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useRefreshStatus } from '../../hooks/useRefreshStatus';
import apiClient from '../../services/apiClient';
import type { RefreshStatus } from '../../types/dashboard';

vi.mock('../../services/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockGet = vi.mocked(apiClient.get);

const sampleStatus: RefreshStatus = {
  lastRefresh: '2026-04-17T08:30:00Z',
  status: 'success',
  nextScheduled: '2026-04-17T09:00:00Z',
};

describe('useRefreshStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch last refresh timestamp and status on mount', async () => {
    // Arrange
    mockGet.mockResolvedValueOnce({ data: sampleStatus });

    // Act
    const { result } = renderHook(() => useRefreshStatus());

    // Assert
    await waitFor(() => {
      expect(result.current.lastRefresh).toBe('2026-04-17T08:30:00Z');
    });
    expect(result.current.status).toBe('success');
    expect(result.current.nextScheduled).toBe('2026-04-17T09:00:00Z');
    expect(mockGet).toHaveBeenCalledWith('/api/refresh-status');
  });

  it('should return default values when API fails', async () => {
    // Arrange
    mockGet.mockRejectedValueOnce(new Error('Network error'));

    // Act
    const { result } = renderHook(() => useRefreshStatus());

    // Assert — wait for the fetch attempt to complete, then verify defaults
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledTimes(1);
    });
    expect(result.current.lastRefresh).toBeNull();
    expect(result.current.status).toBe('unknown');
    expect(result.current.nextScheduled).toBe('');
  });
});
