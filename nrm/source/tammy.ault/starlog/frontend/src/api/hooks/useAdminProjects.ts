import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { Project } from '../../types';

// ── Request DTOs ──

interface CreateProjectRequest {
  name: string;
  allocatedHours?: number | null;
}

interface UpdateProjectRequest {
  name: string;
  allocatedHours?: number | null;
}

// ── List hook ──

interface UseAdminProjectsResult {
  data: Project[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAdminProjects(
  includeInactive = true,
): UseAdminProjectsResult {
  const [data, setData] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<Project[]>('/api/projects', {
        params: { includeInactive },
      });
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load projects';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return { data, isLoading, error, refetch: fetchProjects };
}

// ── Mutation hooks ──

interface MutationResult<TInput> {
  mutate: (input: TInput) => Promise<Project>;
  isLoading: boolean;
  error: string | null;
}

export function useCreateProject(): MutationResult<CreateProjectRequest> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (input: CreateProjectRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<Project>('/api/projects', input);
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create project';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { mutate, isLoading, error };
}

export function useUpdateProject(): MutationResult<{
  id: number;
  data: UpdateProjectRequest;
}> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (input: { id: number; data: UpdateProjectRequest }) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.put<Project>(
          `/api/projects/${input.id}`,
          input.data,
        );
        return response.data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to update project';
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

export function useToggleProjectStatus(): MutationResult<{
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
        const response = await apiClient.patch<Project>(
          `/api/projects/${input.id}/${action}`,
        );
        return response.data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : `Failed to ${action} project`;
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
