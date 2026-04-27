import { useState, useEffect, useCallback } from 'react';
import { fetchSummary, fetchRecentLoads, fetchRecentErrors, fetchLoadLookup } from '../mocks/mockData';
import type { DashboardSummary, LoadLookupResult, PagedResult, ProcessedLoad, ErrorLog } from '../types';

// ---------- Dashboard Summary ----------

export function useDashboardSummary(refreshIntervalMs = 30_000) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await fetchSummary();
      setData(result);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, refreshIntervalMs);
    return () => clearInterval(interval);
  }, [load, refreshIntervalMs]);

  return { data, loading, error, refresh: load };
}

// ---------- Recent Loads (paginated) ----------

export function useRecentLoads(page = 1, pageSize = 20) {
  const [data, setData] = useState<PagedResult<ProcessedLoad> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchRecentLoads(page, pageSize)
      .then(json => { if (!cancelled) setData(json); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unknown error'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, pageSize]);

  return { data, loading, error };
}

// ---------- Recent Errors (paginated) ----------

export function useRecentErrors(page = 1, pageSize = 20) {
  const [data, setData] = useState<PagedResult<ErrorLog> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchRecentErrors(page, pageSize)
      .then(json => { if (!cancelled) setData(json); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unknown error'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, pageSize]);

  return { data, loading, error };
}

// ---------- Load Lookup ----------

export function useLoadLookup() {
  const [result, setResult] = useState<LoadLookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const lookup = useCallback(async (loadId: string) => {
    setLoading(true);
    setResult(null);
    setError(null);
    setNotFound(false);
    try {
      const data = await fetchLoadLookup(loadId.trim());
      if (!data) { setNotFound(true); return; }
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  return { result, loading, error, notFound, lookup };
}
