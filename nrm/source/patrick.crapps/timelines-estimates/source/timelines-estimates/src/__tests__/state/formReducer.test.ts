import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formReducer } from '../../state/formReducer';
import type { FormAction } from '../../state/formReducer';
import type { FormState } from '../../engine/types';
import { DEFAULT_FORM_STATE, EXAMPLE_PROJECT } from '../../data/exampleProject';

// Fix projectDate to a stable value for snapshot comparisons
const FIXED_DATE = '2026-04-08';

describe('formReducer', () => {
  let baseState: FormState;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`${FIXED_DATE}T12:00:00Z`));
    baseState = { ...DEFAULT_FORM_STATE, projectDate: FIXED_DATE };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('SET_FIELD updates the correct field', () => {
    const action: FormAction = { type: 'SET_FIELD', field: 'projectName', value: 'New Name' };
    const result = formReducer(baseState, action);

    expect(result.projectName).toBe('New Name');
    // Other fields unchanged
    expect(result.projectDescription).toBe(baseState.projectDescription);
  });

  it('SET_FIELD updates a non-string field', () => {
    const newPhases = { ...baseState.workflowPhases, specify: false };
    const action: FormAction = { type: 'SET_FIELD', field: 'workflowPhases', value: newPhases };
    const result = formReducer(baseState, action);

    expect(result.workflowPhases.specify).toBe(false);
  });

  it('RESET returns DEFAULT_FORM_STATE with today as projectDate', () => {
    const modified = { ...baseState, projectName: 'Modified' };
    const result = formReducer(modified, { type: 'RESET' });

    expect(result.projectName).toBe(DEFAULT_FORM_STATE.projectName);
    expect(result.projectDate).toBe(FIXED_DATE);
    expect(result.screens).toBe(DEFAULT_FORM_STATE.screens);
  });

  it('LOAD_EXAMPLE returns EXAMPLE_PROJECT with today as projectDate', () => {
    const result = formReducer(baseState, { type: 'LOAD_EXAMPLE' });

    expect(result.projectName).toBe(EXAMPLE_PROJECT.projectName);
    expect(result.projectDescription).toBe(EXAMPLE_PROJECT.projectDescription);
    expect(result.projectDate).toBe(FIXED_DATE);
    expect(result.frontend).toBe(EXAMPLE_PROJECT.frontend);
  });

  it('LOAD returns the provided payload exactly', () => {
    const payload: FormState = {
      ...EXAMPLE_PROJECT,
      projectName: 'Custom Load',
      projectDate: '2025-01-01',
    };
    const result = formReducer(baseState, { type: 'LOAD', state: payload });

    expect(result).toEqual(payload);
  });

  it('unknown action returns current state', () => {
    // Force an unknown action type for the default branch
    const action = { type: 'UNKNOWN_ACTION' } as unknown as FormAction;
    const result = formReducer(baseState, action);

    expect(result).toBe(baseState);
  });
});
