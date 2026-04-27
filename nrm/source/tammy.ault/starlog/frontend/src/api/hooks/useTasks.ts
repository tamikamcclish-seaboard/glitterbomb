import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { TaskItem, TaskCategory } from '../../types';

interface UseTasksParams {
  projectId?: number | null;
  category?: TaskCategory;
}

interface UseTasksResult {
  data: TaskItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTasks(params?: UseTasksParams): UseTasksResult {
  const [data, setData] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const projectId = params?.projectId;
  const category = params?.category;

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams: Record<string, string | number> = {};
      if (projectId != null) queryParams.projectId = projectId;
      if (category) queryParams.category = category;

      const response = await apiClient.get<TaskItem[]>('/api/tasks', {
        params: queryParams,
      });
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load tasks';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, category]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return { data, isLoading, error, refetch: fetchTasks };
}
