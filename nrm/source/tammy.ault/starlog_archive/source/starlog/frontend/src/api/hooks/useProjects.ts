import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { Project } from '../../types';

interface UseProjectsResult {
  data: Project[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useProjects(): UseProjectsResult {
  const [data, setData] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<Project[]>('/api/projects');
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load projects';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return { data, isLoading, error, refetch: fetchProjects };
}
