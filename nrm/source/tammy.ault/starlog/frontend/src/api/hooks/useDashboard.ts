import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { PersonalDashboardResponse } from '../../types';

interface UseDashboardResult {
  data: PersonalDashboardResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function formatWeekStart(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function useDashboard(weekStart: Date): UseDashboardResult {
  const [data, setData] = useState<PersonalDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<PersonalDashboardResponse>(
        '/api/dashboard/personal',
        { params: { weekStart: formatWeekStart(weekStart) } },
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load dashboard data';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return { data, isLoading, error, refetch: fetchDashboard };
}
