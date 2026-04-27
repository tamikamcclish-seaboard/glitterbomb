// src/utils/conversionEngine.ts
// SINGLE SOURCE OF TRUTH for kg→lb conversion logic.
// KG_TO_LBS is the authoritative constant — never duplicated elsewhere.
// All functions are pure (no side effects) for testability per NF4.

import type { Precision } from '../types';

/** Authoritative conversion factor per SPEC F1 */
export const KG_TO_LBS = 2.20462262185;

/**
 * Convert kg to lbs using the full-precision factor.
 * Never applies rounding here — rounding is a display concern (formatLbs).
 * Enforces single-conversion: caller must pass raw kg, never a previously converted lbs value.
 */
export function convertKgToLbs(kg: number): number {
  return kg * KG_TO_LBS;
}

/**
 * Format a lbs value to the selected decimal precision per SPEC F2.
 * Rounding is applied ONLY at the display/output boundary — never mid-calculation.
 */
export function formatLbs(lbs: number, precision: Precision): string {
  if (precision === 4) return lbs.toFixed(4);
  if (precision === 6) return lbs.toFixed(6);
  // Full precision: use all significant digits of the conversion factor (11 sig digits)
  // toPrecision(13) covers the full factor range; strip trailing zeros beyond 4dp min
  const s = lbs.toPrecision(13);
  // Remove trailing zeros but keep at minimum 4 decimal places
  return s.replace(/(\.\d{4,}?)0+$/, '$1').replace(/\.$/, '');
}

/**
 * Display kg with a consistent 4 decimal places.
 */
export function formatKg(kg: number): string {
  return kg.toFixed(4);
}

/**
 * Validate a weight input per SPEC F5.
 * Returns true if value is a finite positive number.
 */
export function validateWeight(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false;
  const n = Number(value);
  return isFinite(n) && n > 0;
}

/**
 * Return a human-readable label for the given precision setting.
 */
export function precisionLabel(precision: Precision): string {
  if (precision === 4) return '4 Decimal Places';
  if (precision === 6) return '6 Decimal Places';
  return 'Full Precision';
}

/**
 * Return the example text showing 1 kg in the selected precision.
 */
export function precisionHint(precision: Precision): string {
  const ex = formatLbs(KG_TO_LBS, precision);
  return `e.g. 1 kg = ${ex} lbs`;
}
