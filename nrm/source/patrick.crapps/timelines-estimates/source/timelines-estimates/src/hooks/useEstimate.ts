import { useMemo } from 'react';
import type { FormState, Assumptions, EstimateResult } from '../engine/types';
import { calculateEstimate } from '../engine/calculator';

export function useEstimate(formState: FormState, assumptions: Assumptions): EstimateResult {
  return useMemo(() => calculateEstimate(formState, assumptions), [formState, assumptions]);
}
