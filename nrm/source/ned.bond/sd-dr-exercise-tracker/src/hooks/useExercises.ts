import { useCallback, useEffect, useState } from 'react';
import type { ExerciseSummary } from '../types';
import { createExercise as apiCreateExercise, deleteExercise as apiDeleteExercise, fetchExercises } from '../utils/api';

export function useExercises() {
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchExercises();
      setExercises(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load exercises');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createExercise = useCallback(async (name: string): Promise<number> => {
    const created = await apiCreateExercise({ name });
    await refresh();
    return created.id;
  }, [refresh]);

  const removeExercise = useCallback(async (id: number) => {
    await apiDeleteExercise(id);
    await refresh();
  }, [refresh]);

  return { exercises, loading, error, createExercise, removeExercise, refresh };
}
