import { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
import type { RefreshStatus } from '../types/dashboard';

interface UseRefreshStatusResult {
  lastRefresh: string | null;
  status: string;
  nextScheduled: string;
  refetchStatus: () => void;
}

export function useRefreshStatus(): UseRefreshStatusResult {
  const [data, setData] = useState<RefreshStatus | null>(null);

  const fetchStatus = async () => {
    try {
      const response = await apiClient.get<RefreshStatus>('/api/refresh-status');
      setData(response.data);
    } catch {
      // Silently fail — refresh status is informational
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  return {
    lastRefresh: data?.lastRefresh ?? null,
    status: data?.status ?? 'unknown',
    nextScheduled: data?.nextScheduled ?? '',
    refetchStatus: fetchStatus,
  };
}
