import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { TaskItem, TaskCategory } from '../../types';

// ── Request DTOs ──

interface CreateTaskRequest {
  name: string;
  category: TaskCategory;
  projectId: number | null;
}

interface UpdateTaskRequest {
  name: string;
  category: TaskCategory;
  projectId: number | null;
}

// ── List hook ──

interface UseAdminTasksResult {
  data: TaskItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAdminTasks(includeInactive = true): UseAdminTasksResult {
  const [data, setData] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<TaskItem[]>('/api/tasks', {
        params: { includeInactive },
      });
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load tasks';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return { data, isLoading, error, refetch: fetchTasks };
}

// ── Mutation hooks ──

interface MutationResult<TInput> {
  mutate: (input: TInput) => Promise<TaskItem>;
  isLoading: boolean;
  error: string | null;
}

export function useCreateTask(): MutationResult<CreateTaskRequest> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (input: CreateTaskRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<TaskItem>('/api/tasks', input);
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create task';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { mutate, isLoading, error };
}

export function useUpdateTask(): MutationResult<{
  id: number;
  data: UpdateTaskRequest;
}> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (input: { id: number; data: UpdateTaskRequest }) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.put<TaskItem>(
          `/api/tasks/${input.id}`,
          input.data,
        );
        return response.data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to update task';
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

export function useToggleTaskStatus(): MutationResult<{
  id: number;
  activate: boolean;
}> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (input: { id: number; activate: boolean }) => {
      setIsLoading(true);
      setError(null);
      const action = input.activate ? 'activate' : 'deactivate';
      try {
        const response = await apiClient.patch<TaskItem>(
          `/api/tasks/${input.id}/${action}`,
        );
        return response.data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : `Failed to ${action} task`;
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
