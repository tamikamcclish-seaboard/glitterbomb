import { useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';
import type { Incident, Problem } from '../types/dashboard';

interface UseDashboardDataResult {
  incidents: Incident[];
  problems: Problem[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useDashboardData(): UseDashboardDataResult {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/dashboard');
      setIncidents(response.data.incidents ?? []);
      setProblems(response.data.problems ?? []);
    } catch {
      setError('Unable to load dashboard data. Displaying last cached snapshot.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { incidents, problems, loading, error, refetch: fetchData };
}
