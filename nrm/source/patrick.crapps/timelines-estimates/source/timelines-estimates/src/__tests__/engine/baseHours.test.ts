import { describe, it, expect } from 'vitest';
import { BASE_HOURS } from '../../engine/baseHours';

describe('BASE_HOURS (FR-10A)', () => {
  it('has exactly 33 entries', () => {
    expect(BASE_HOURS).toHaveLength(33);
  });

  it('every entry has a non-empty category', () => {
    for (const entry of BASE_HOURS) {
      expect(entry.category).toBeTruthy();
      expect(typeof entry.category).toBe('string');
    }
  });

  it('every entry has a non-empty subItem', () => {
    for (const entry of BASE_HOURS) {
      expect(entry.subItem).toBeTruthy();
      expect(typeof entry.subItem).toBe('string');
    }
  });

  it('every entry has baseHours > 0', () => {
    for (const entry of BASE_HOURS) {
      expect(entry.baseHours).toBeGreaterThan(0);
    }
  });

  it('every entry has valid aiAccelerated value', () => {
    const validValues = ['yes', 'partial', 'no'];
    for (const entry of BASE_HOURS) {
      expect(validValues).toContain(entry.aiAccelerated);
    }
  });

  it('every entry has numeric blendFactor >= 0', () => {
    for (const entry of BASE_HOURS) {
      expect(typeof entry.blendFactor).toBe('number');
      expect(entry.blendFactor).toBeGreaterThanOrEqual(0);
    }
  });

  it('all partial entries have blendFactor > 0', () => {
    const partialEntries = BASE_HOURS.filter((e) => e.aiAccelerated === 'partial');
    expect(partialEntries.length).toBeGreaterThan(0);
    for (const entry of partialEntries) {
      expect(entry.blendFactor).toBeGreaterThan(0);
    }
  });

  it('all non-partial entries have blendFactor === 0', () => {
    const nonPartialEntries = BASE_HOURS.filter((e) => e.aiAccelerated !== 'partial');
    expect(nonPartialEntries.length).toBeGreaterThan(0);
    for (const entry of nonPartialEntries) {
      expect(entry.blendFactor).toBe(0);
    }
  });
});
