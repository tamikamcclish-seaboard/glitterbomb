import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { User, UserRole, SyncResult } from '../../types';

// ── List hook ──

interface UseAdminUsersResult {
  data: User[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAdminUsers(): UseAdminUsersResult {
  const [data, setData] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<User[]>('/api/users');
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load users';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { data, isLoading, error, refetch: fetchUsers };
}

// ── Update role mutation ──

interface UseUpdateUserRoleResult {
  mutate: (input: { id: number; role: UserRole }) => Promise<User>;
  isLoading: boolean;
  error: string | null;
}

export function useUpdateUserRole(): UseUpdateUserRoleResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (input: { id: number; role: UserRole }) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put<User>(
        `/api/users/${encodeURIComponent(input.id)}/role`,
        { role: input.role },
      );
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update user role';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { mutate, isLoading, error };
}

// ── Update manager mutation ──

interface UseUpdateUserManagerResult {
  mutate: (input: { id: number; managerId: number | null }) => Promise<User>;
  isLoading: boolean;
  error: string | null;
}

export function useUpdateUserManager(): UseUpdateUserManagerResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (input: { id: number; managerId: number | null }) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.put<User>(
          `/api/users/${encodeURIComponent(input.id)}/manager`,
          { managerId: input.managerId ?? 0 },
        );
        return response.data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Failed to update manager assignment';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return { mutate, isLoading, error };
}

// ── Sync users mutation ──

interface UseSyncUsersResult {
  sync: () => Promise<SyncResult>;
  isLoading: boolean;
  error: string | null;
}

export function useSyncUsers(): UseSyncUsersResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sync = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<SyncResult>('/api/users/sync');
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to sync users from AD';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { sync, isLoading, error };
}
