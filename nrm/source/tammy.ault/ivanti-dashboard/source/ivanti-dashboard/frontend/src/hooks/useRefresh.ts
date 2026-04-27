import { useState } from 'react';
import apiClient from '../services/apiClient';

interface UseRefreshResult {
  isRefreshing: boolean;
  refreshError: string | null;
  triggerRefresh: (onSuccess?: () => void) => Promise<void>;
}

export function useRefresh(): UseRefreshResult {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const triggerRefresh = async (onSuccess?: () => void) => {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      await apiClient.post('/api/refresh');
      onSuccess?.();
    } catch {
      setRefreshError('Refresh failed — data may be stale');
    } finally {
      setIsRefreshing(false);
    }
  };

  return { isRefreshing, refreshError, triggerRefresh };
}
