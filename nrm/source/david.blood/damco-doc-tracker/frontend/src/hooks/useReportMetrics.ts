import { useState, useEffect, useCallback } from 'react';
import { getReportMetrics } from '../services/reportService';
import type { ReportMetrics } from '../types/report';

export function useReportMetrics() {
  const [metrics, setMetrics] = useState<ReportMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getReportMetrics();
      setMetrics(data);
    } catch {
      setError('Failed to load report metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { metrics, loading, error, refetch: fetch };
}
