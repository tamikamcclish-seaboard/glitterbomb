import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRefresh } from '../../hooks/useRefresh';
import apiClient from '../../services/apiClient';

vi.mock('../../services/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockPost = vi.mocked(apiClient.post);

describe('useRefresh', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should trigger POST to /api/refresh', async () => {
    // Arrange
    mockPost.mockResolvedValueOnce({ data: {} });
    const { result } = renderHook(() => useRefresh());

    // Act
    await act(async () => {
      await result.current.triggerRefresh();
    });

    // Assert
    expect(mockPost).toHaveBeenCalledWith('/api/refresh');
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  it('should set isRefreshing during the call', async () => {
    // Arrange — control when the promise resolves
    let resolvePost!: (value: unknown) => void;
    mockPost.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePost = resolve;
      }),
    );
    const { result } = renderHook(() => useRefresh());

    // Act — start refresh but don't await
    let refreshPromise: Promise<void>;
    act(() => {
      refreshPromise = result.current.triggerRefresh();
    });

    // Assert — isRefreshing should be true while call is in flight
    expect(result.current.isRefreshing).toBe(true);

    // Resolve the post and wait for completion
    await act(async () => {
      resolvePost({ data: {} });
      await refreshPromise;
    });

    expect(result.current.isRefreshing).toBe(false);
  });

  it('should call onSuccess callback on success', async () => {
    // Arrange
    mockPost.mockResolvedValueOnce({ data: {} });
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useRefresh());

    // Act
    await act(async () => {
      await result.current.triggerRefresh(onSuccess);
    });

    // Assert
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(result.current.refreshError).toBeNull();
  });

  it('should set refreshError on API failure', async () => {
    // Arrange
    mockPost.mockRejectedValueOnce(new Error('Server error'));
    const { result } = renderHook(() => useRefresh());

    // Act
    await act(async () => {
      await result.current.triggerRefresh();
    });

    // Assert
    expect(result.current.refreshError).toBe('Refresh failed — data may be stale');
    expect(result.current.isRefreshing).toBe(false);
  });
});
