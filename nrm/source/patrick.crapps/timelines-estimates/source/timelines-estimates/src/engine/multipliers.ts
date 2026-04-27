// engine/multipliers.ts — Scope and complexity multipliers (SPEC FR-10B, FR-10C)

import type { ScreensScope, EndpointsScope, Complexity } from './types';

export const SCOPE_MULTIPLIERS: Record<ScreensScope | EndpointsScope, number> = {
  none: 0.0,
  small: 1.0,
  medium: 1.5,
  large: 2.2,
  enterprise: 3.0,
};

export const COMPLEXITY_MULTIPLIERS: Record<Complexity, number> = {
  simple: 1.0,
  moderate: 1.3,
  complex: 1.7,
  veryComplex: 2.2,
};

export function getScopeMultiplier(screens: ScreensScope, endpoints: EndpointsScope): number {
  return Math.max(SCOPE_MULTIPLIERS[screens], SCOPE_MULTIPLIERS[endpoints]);
}

export function getComplexityMultiplier(complexity: Complexity): number {
  return COMPLEXITY_MULTIPLIERS[complexity];
}
