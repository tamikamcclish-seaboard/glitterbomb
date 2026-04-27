import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExercisePlan } from '../types';
import { updateExercise } from '../utils/api';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const DEBOUNCE_MS = 1500;

export function useAutoSave(exerciseId: number | null, exercisePlan: ExercisePlan) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialLoadRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Skip the first render (initial load from API — not a user change)
  useEffect(() => {
    if (initialLoadRef.current) {
      initialLoadRef.current = false;
      return;
    }

    if (exerciseId === null) {
      return;
    }

    // Clear any pending debounce
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      // Abort any in-flight save
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setSaveStatus('saving');

      updateExercise(exerciseId, exercisePlan)
        .then(() => {
          if (!controller.signal.aborted) {
            setSaveStatus('saved');
            setLastSavedAt(new Date());
          }
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            setSaveStatus('error');
            console.error('Auto-save failed:', error);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [exerciseId, exercisePlan]);

  const resetSaveState = useCallback(() => {
    initialLoadRef.current = true;
    setSaveStatus('idle');
    setLastSavedAt(null);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return { saveStatus, lastSavedAt, resetSaveState };
}
