import { useEffect, useRef } from 'react';
import type { FormState, Assumptions } from '../engine/types';
import { DEFAULT_FORM_STATE, DEFAULT_ASSUMPTIONS } from '../data/exampleProject';

const FORM_KEY = 'timelines-estimates-form';
const ASSUMPTIONS_KEY = 'timelines-estimates-assumptions';

function safeParse<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadInitialFormState(): FormState {
  return safeParse<FormState>(FORM_KEY, DEFAULT_FORM_STATE);
}

export function loadInitialAssumptions(): Assumptions {
  return safeParse<Assumptions>(ASSUMPTIONS_KEY, DEFAULT_ASSUMPTIONS);
}

export function useFormPersistence(formState: FormState): void {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    localStorage.setItem(FORM_KEY, JSON.stringify(formState));
  }, [formState]);
}

export function useAssumptionsPersistence(assumptions: Assumptions): void {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    localStorage.setItem(ASSUMPTIONS_KEY, JSON.stringify(assumptions));
  }, [assumptions]);
}
