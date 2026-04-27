import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import apiClient from '../apiClient';
import type { TimeEntry, TimeEntryRequest } from '../../types';

function formatWeekStart(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface UseTimeEntryResult {
  data: TimeEntry | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTimeEntry(weekStart: Date): UseTimeEntryResult {
  const [data, setData] = useState<TimeEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntry = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<TimeEntry>('/api/time-entries', {
        params: { weekStart: formatWeekStart(weekStart) },
      });
      setData(response.data);
    } catch (err) {
      // 404 means no entry exists for this week — that's expected, not an error
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setData(null);
      } else {
        const message =
          err instanceof Error ? err.message : 'Failed to load time entry';
        setError(message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchEntry();
  }, [fetchEntry]);

  return { data, isLoading, error, refetch: fetchEntry };
}

interface UseUpsertTimeEntryResult {
  upsert: (request: TimeEntryRequest) => Promise<TimeEntry>;
  isLoading: boolean;
  error: string | null;
}

export function useUpsertTimeEntry(): UseUpsertTimeEntryResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upsert = useCallback(async (request: TimeEntryRequest): Promise<TimeEntry> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<TimeEntry>('/api/time-entries', request);
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save time entry';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { upsert, isLoading, error };
}

interface UseSubmitTimeEntryResult {
  submit: (id: number) => Promise<TimeEntry>;
  isLoading: boolean;
  error: string | null;
}

export function useSubmitTimeEntry(): UseSubmitTimeEntryResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (id: number): Promise<TimeEntry> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<TimeEntry>(
        `/api/time-entries/${encodeURIComponent(id)}/submit`,
      );
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to submit time entry';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { submit, isLoading, error };
}

interface UsePrepopulateResult {
  data: TimeEntry | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function usePrepopulate(weekStart: Date): UsePrepopulateResult {
  const [data, setData] = useState<TimeEntry | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPrepopulate = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<TimeEntry>(
        '/api/time-entries/prepopulate',
        { params: { weekStart: formatWeekStart(weekStart) } },
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load prepopulated data';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  return { data, isLoading, error, refetch: fetchPrepopulate };
}
