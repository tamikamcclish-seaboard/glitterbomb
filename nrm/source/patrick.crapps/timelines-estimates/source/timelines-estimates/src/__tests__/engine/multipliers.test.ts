import { describe, it, expect } from 'vitest';
import {
  SCOPE_MULTIPLIERS,
  COMPLEXITY_MULTIPLIERS,
  getScopeMultiplier,
  getComplexityMultiplier,
} from '../../engine/multipliers';
import { ScreensScope, EndpointsScope, Complexity } from '../../engine/types';

describe('SCOPE_MULTIPLIERS (FR-10B)', () => {
  it('none → 0.0', () => {
    expect(SCOPE_MULTIPLIERS.none).toBe(0.0);
  });

  it('small → 1.0', () => {
    expect(SCOPE_MULTIPLIERS.small).toBe(1.0);
  });

  it('medium → 1.5', () => {
    expect(SCOPE_MULTIPLIERS.medium).toBe(1.5);
  });

  it('large → 2.2', () => {
    expect(SCOPE_MULTIPLIERS.large).toBe(2.2);
  });

  it('enterprise → 3.0', () => {
    expect(SCOPE_MULTIPLIERS.enterprise).toBe(3.0);
  });
});

describe('getScopeMultiplier', () => {
  it('returns the HIGHER of screens vs endpoints', () => {
    // screens=medium (1.5), endpoints=large (2.2) → 2.2
    expect(getScopeMultiplier(ScreensScope.medium, EndpointsScope.large)).toBe(2.2);
  });

  it('returns screens value when screens > endpoints', () => {
    // screens=enterprise (3.0), endpoints=small (1.0) → 3.0
    expect(getScopeMultiplier(ScreensScope.enterprise, EndpointsScope.small)).toBe(3.0);
  });

  it('returns 0 when both are none', () => {
    expect(getScopeMultiplier(ScreensScope.none, EndpointsScope.none)).toBe(0);
  });
});

describe('COMPLEXITY_MULTIPLIERS (FR-10C)', () => {
  it('simple → 1.0', () => {
    expect(COMPLEXITY_MULTIPLIERS.simple).toBe(1.0);
  });

  it('moderate → 1.3', () => {
    expect(COMPLEXITY_MULTIPLIERS.moderate).toBe(1.3);
  });

  it('complex → 1.7', () => {
    expect(COMPLEXITY_MULTIPLIERS.complex).toBe(1.7);
  });

  it('veryComplex → 2.2', () => {
    expect(COMPLEXITY_MULTIPLIERS.veryComplex).toBe(2.2);
  });
});

describe('getComplexityMultiplier', () => {
  it('returns correct value for each complexity level', () => {
    expect(getComplexityMultiplier(Complexity.simple)).toBe(1.0);
    expect(getComplexityMultiplier(Complexity.moderate)).toBe(1.3);
    expect(getComplexityMultiplier(Complexity.complex)).toBe(1.7);
    expect(getComplexityMultiplier(Complexity.veryComplex)).toBe(2.2);
  });
});
