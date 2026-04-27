import type { FormState } from '../engine/types';
import { DEFAULT_FORM_STATE, EXAMPLE_PROJECT } from '../data/exampleProject';

export type FormAction =
  | { type: 'SET_FIELD'; field: keyof FormState; value: FormState[keyof FormState] }
  | { type: 'RESET' }
  | { type: 'LOAD_EXAMPLE' }
  | { type: 'LOAD'; state: FormState };

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'RESET':
      return { ...DEFAULT_FORM_STATE, projectDate: new Date().toISOString().split('T')[0] };
    case 'LOAD_EXAMPLE':
      return { ...EXAMPLE_PROJECT, projectDate: new Date().toISOString().split('T')[0] };
    case 'LOAD':
      return action.state;
    default:
      return state;
  }
}
