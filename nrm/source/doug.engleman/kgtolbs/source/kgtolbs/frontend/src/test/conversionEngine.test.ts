// src/test/conversionEngine.test.ts
// Milestone 1 — Task 6: Unit tests for conversionEngine.ts
// Tests all 6 seed items × 3 precision modes, validation, and determinism.

import { describe, it, expect } from 'vitest';
import {
  KG_TO_LBS,
  convertKgToLbs,
  formatLbs,
  formatKg,
  validateWeight,
} from '../utils/conversionEngine';
import CATALOG from '../data/catalog';

// ─── Constant ───────────────────────────────────────────────────────────────

describe('KG_TO_LBS constant', () => {
  it('equals the authoritative value from SPEC F1', () => {
    expect(KG_TO_LBS).toBe(2.20462262185);
  });
});

// ─── convertKgToLbs ─────────────────────────────────────────────────────────

describe('convertKgToLbs', () => {
  it('converts 1 kg correctly', () => {
    expect(convertKgToLbs(1)).toBe(2.20462262185);
  });

  it('converts 0 kg to 0', () => {
    expect(convertKgToLbs(0)).toBe(0);
  });

  it('returns a raw unrounded number (no rounding at conversion boundary)', () => {
    const result = convertKgToLbs(12.5);
    // Must equal the mathematical product — no rounding applied
    expect(result).toBe(12.5 * 2.20462262185);
  });

  // All 6 seed items — spot-check raw multiplication
  CATALOG.forEach(item => {
    it(`converts ${item.id} (${item.unitWeightKg} kg) deterministically`, () => {
      const r1 = convertKgToLbs(item.unitWeightKg);
      const r2 = convertKgToLbs(item.unitWeightKg);
      expect(r1).toBe(r2); // determinism per SPEC F6
      expect(r1).toBe(item.unitWeightKg * KG_TO_LBS);
    });
  });
});

// ─── formatLbs — 4 decimal places ────────────────────────────────────────────

describe('formatLbs — precision 4', () => {
  it('formats 1 kg → lbs to 4dp: 2.2046', () => {
    expect(formatLbs(convertKgToLbs(1), 4)).toBe('2.2046');
  });

  it('item 80137 (12.50 kg) → 27.5578 at 4dp', () => {
    expect(formatLbs(convertKgToLbs(12.5), 4)).toBe('27.5578');
  });

  it('item 80312 (5.00 kg) → 11.0231 at 4dp', () => {
    expect(formatLbs(convertKgToLbs(5.0), 4)).toBe('11.0231');
  });

  it('item 80488 (20.00 kg) → 44.0925 at 4dp', () => {
    expect(formatLbs(convertKgToLbs(20.0), 4)).toBe('44.0925');
  });

  it('always returns a string with exactly 4 decimal places', () => {
    const result = formatLbs(convertKgToLbs(8.75), 4);
    const decimals = result.split('.')[1];
    expect(decimals).toHaveLength(4);
  });
});

// ─── formatLbs — 6 decimal places ────────────────────────────────────────────

describe('formatLbs — precision 6', () => {
  it('formats 1 kg → lbs to 6dp: 2.204623', () => {
    expect(formatLbs(convertKgToLbs(1), 6)).toBe('2.204623');
  });

  it('item 80245 (8.75 kg) → 19.290448 at 6dp', () => {
    expect(formatLbs(convertKgToLbs(8.75), 6)).toBe('19.290448');
  });

  it('item 80521 (3.25 kg) → 7.165024 at 6dp', () => {
    expect(formatLbs(convertKgToLbs(3.25), 6)).toBe('7.165024');
  });

  it('always returns a string with exactly 6 decimal places', () => {
    const result = formatLbs(convertKgToLbs(1.8), 6);
    const decimals = result.split('.')[1];
    expect(decimals).toHaveLength(6);
  });
});

// ─── formatLbs — full precision ──────────────────────────────────────────────

describe('formatLbs — full precision', () => {
  it('shows maximum significant digits for 1 kg', () => {
    const result = formatLbs(convertKgToLbs(1), 'full');
    expect(result).toBe('2.20462262185');
  });

  it('item 80137 (12.50 kg) full precision contains at least 4 decimals', () => {
    const result = formatLbs(convertKgToLbs(12.5), 'full');
    const decimals = result.split('.')[1] ?? '';
    expect(decimals.length).toBeGreaterThanOrEqual(4);
  });

  it('full precision never applies 4dp rounding (not equal to 4dp output)', () => {
    const full = parseFloat(formatLbs(convertKgToLbs(8.75), 'full'));
    const fourDp = parseFloat(formatLbs(convertKgToLbs(8.75), 4));
    // Full precision has more sig figs than 4dp
    expect(full.toPrecision(8)).not.toBe(fourDp.toPrecision(8));
  });
});

// ─── formatKg ────────────────────────────────────────────────────────────────

describe('formatKg', () => {
  it('formats 12.5 as 12.5000', () => {
    expect(formatKg(12.5)).toBe('12.5000');
  });

  it('always returns exactly 4 decimal places', () => {
    expect(formatKg(1)).toBe('1.0000');
    expect(formatKg(100)).toBe('100.0000');
  });
});

// ─── validateWeight ──────────────────────────────────────────────────────────

describe('validateWeight', () => {
  it('accepts positive numbers', () => {
    expect(validateWeight(1)).toBe(true);
    expect(validateWeight(12.5)).toBe(true);
    expect(validateWeight(0.001)).toBe(true);
  });

  it('rejects zero', () => {
    expect(validateWeight(0)).toBe(false);
  });

  it('rejects negative numbers', () => {
    expect(validateWeight(-1)).toBe(false);
    expect(validateWeight(-0.001)).toBe(false);
  });

  it('rejects non-numeric strings', () => {
    expect(validateWeight('abc')).toBe(false);
    expect(validateWeight('12abc')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(validateWeight('')).toBe(false);
  });

  it('rejects null and undefined', () => {
    expect(validateWeight(null)).toBe(false);
    expect(validateWeight(undefined)).toBe(false);
  });

  it('rejects Infinity', () => {
    expect(validateWeight(Infinity)).toBe(false);
  });

  it('accepts numeric strings that represent positive numbers', () => {
    expect(validateWeight('12.5')).toBe(true);
    expect(validateWeight('1')).toBe(true);
  });
});

// ─── Determinism (SPEC F6) ────────────────────────────────────────────────────

describe('Determinism — SPEC F6', () => {
  const precisions = [4, 6, 'full'] as const;

  CATALOG.forEach(item => {
    precisions.forEach(p => {
      it(`${item.id} at precision=${p} always produces same result`, () => {
        const r1 = formatLbs(convertKgToLbs(item.unitWeightKg), p);
        const r2 = formatLbs(convertKgToLbs(item.unitWeightKg), p);
        expect(r1).toBe(r2);
      });
    });
  });
});

// ─── Extended weight precision consistency ────────────────────────────────────

describe('Extended weight — precision consistency', () => {
  it('qty 2 of item 80137 (3.20 kg) at full precision: 14.1096', () => {
    const qty = 2;
    const item = CATALOG.find(i => i.id === '80137')!;
    const extKg  = item.unitWeightKg * qty;
    const extLbs = convertKgToLbs(extKg);  // single conversion of extended weight
    const formatted = formatLbs(extLbs, 'full');
    // Expected: 3.20 * 2 = 6.40 kg → 6.40 * 2.20462262185 ≈ 14.10958
    expect(parseFloat(formatted)).toBeCloseTo(6.4 * KG_TO_LBS, 8);
  });
});
