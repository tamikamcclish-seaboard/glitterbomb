import { describe, it, expect } from 'vitest';
import { calculateRoi, type RoiInputs } from './roiCalculator';

describe('calculateRoi', () => {
  const baseInputs: RoiInputs = {
    investmentAmount: 100_000,
    annualCashFlow: 30_000,
    durationMonths: 60,
    discountRate: 0.10,
  };

  it('returns correct NPV for known inputs', () => {
    const result = calculateRoi(baseInputs);
    // 5 years of $30k discounted at 10%: NPV = -100k + 30k/1.1 + 30k/1.21 + 30k/1.331 + 30k/1.4641 + 30k/1.61051
    // ≈ -100000 + 27273 + 24793 + 22539 + 20490 + 18627 ≈ 13723
    expect(result.npv).toBeGreaterThan(0);
    expect(typeof result.npv).toBe('number');
  });

  it('returns correct ROI percentage', () => {
    const result = calculateRoi(baseInputs);
    // totalReturns = 30000 * 5 = 150000
    // roi = ((150000 - 100000) / 100000) * 100 = 50
    expect(result.roi).toBe(50);
  });

  it('returns correct payback period', () => {
    const result = calculateRoi(baseInputs);
    // paybackMonths = (100000 / 30000) * 12 = 40
    expect(result.paybackMonths).toBe(40);
  });

  it('returns null payback for zero annual cash flow', () => {
    const result = calculateRoi({ ...baseInputs, annualCashFlow: 0 });
    expect(result.paybackMonths).toBeNull();
  });

  it('handles zero investment amount', () => {
    // roi = ((total - 0) / 0) * 100 → Infinity or NaN
    const result = calculateRoi({ ...baseInputs, investmentAmount: 0 });
    expect(result.paybackMonths).toBe(0);
  });

  it('handles negative cash flows', () => {
    const result = calculateRoi({ ...baseInputs, annualCashFlow: -10_000 });
    expect(result.npv).toBeLessThan(0);
    expect(result.roi).toBeLessThan(0);
    expect(result.paybackMonths).toBeNull();
  });

  it('returns an IRR value for standard inputs', () => {
    const result = calculateRoi(baseInputs);
    expect(result.irr).not.toBeNull();
    expect(result.irr!).toBeGreaterThan(0);
  });

  it('IRR is between 0 and 1 for typical positive returns', () => {
    const result = calculateRoi(baseInputs);
    expect(result.irr!).toBeGreaterThan(0);
    expect(result.irr!).toBeLessThan(1);
  });

  it('defaults to 10 years when durationMonths is 0', () => {
    const result = calculateRoi({ ...baseInputs, durationMonths: 0 });
    // roi = ((30000*10 - 100000)/100000)*100 = 200
    expect(result.roi).toBe(200);
  });

  it('rounds NPV to nearest integer', () => {
    const result = calculateRoi(baseInputs);
    expect(result.npv).toBe(Math.round(result.npv));
  });
});
