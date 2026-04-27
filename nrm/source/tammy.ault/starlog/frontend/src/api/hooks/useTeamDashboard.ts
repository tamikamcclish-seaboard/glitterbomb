import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { TeamDashboardResponse, ResourceType, TimeEntryStatus } from '../../types';

function formatWeekStart(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Extended team member row returned by /api/time-entries/team */
export interface TeamTimeEntry {
  timeEntryId: number | null;
  userId: number;
  displayName: string;
  resourceType: ResourceType;
  role: string;
  managerName: string | null;
  weekStartDate: string;
  status: TimeEntryStatus | 'None';
  totalHours: number;
  isOverThreshold: boolean;
  hasSubmitted: boolean;
}

// ── useTeamTimeEntries ──

interface UseTeamTimeEntriesResult {
  data: TeamTimeEntry[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTeamTimeEntries(weekStart: Date): UseTeamTimeEntriesResult {
  const [data, setData] = useState<TeamTimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<TeamTimeEntry[]>(
        '/api/time-entries/team',
        { params: { weekStart: formatWeekStart(weekStart) } },
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load team time entries';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  return { data, isLoading, error, refetch: fetchEntries };
}

// ── useTeamDashboard ──

interface UseTeamDashboardResult {
  data: TeamDashboardResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTeamDashboard(weekStart: Date): UseTeamDashboardResult {
  const [data, setData] = useState<TeamDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<TeamDashboardResponse>(
        '/api/dashboard/team',
        { params: { weekStart: formatWeekStart(weekStart) } },
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load team dashboard';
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

// ── useApproveEntry ──

interface UseApproveEntryResult {
  approve: (id: number) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function useApproveEntry(): UseApproveEntryResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approve = useCallback(async (id: number): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.post(
        `/api/time-entries/${encodeURIComponent(id)}/approve`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to approve entry';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { approve, isLoading, error };
}

// ── useRejectEntry ──

interface UseRejectEntryResult {
  reject: (id: number, reason?: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function useRejectEntry(): UseRejectEntryResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reject = useCallback(
    async (id: number, reason?: string): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        await apiClient.post(
          `/api/time-entries/${encodeURIComponent(id)}/reject`,
          { reason },
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to reject entry';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return { reject, isLoading, error };
}
