import { describe, it, expect } from 'vitest';
import { statusColors } from './statusColors';

describe('statusColors', () => {
  const expectedStatuses = ['unsubmitted', 'pending', 'approved', 'denied', 'remanded', 'closed', 'invalidated'];

  it('has entries for all 7 statuses', () => {
    expect(Object.keys(statusColors)).toHaveLength(7);
    for (const status of expectedStatuses) {
      expect(statusColors[status]).toBeDefined();
    }
  });

  it('each entry has bg, text, and label properties', () => {
    for (const status of expectedStatuses) {
      const entry = statusColors[status];
      expect(entry).toHaveProperty('bg');
      expect(entry).toHaveProperty('text');
      expect(entry).toHaveProperty('label');
    }
  });

  it('labels are human-readable capitalized strings', () => {
    for (const status of expectedStatuses) {
      const label = statusColors[status].label;
      expect(label).toBeTruthy();
      expect(label[0]).toBe(label[0].toUpperCase());
      expect(label.length).toBeGreaterThan(2);
    }
  });

  it('bg and text values are valid hex colors', () => {
    const hexPattern = /^#[0-9A-Fa-f]{6}$/;
    for (const status of expectedStatuses) {
      expect(statusColors[status].bg).toMatch(hexPattern);
      expect(statusColors[status].text).toMatch(hexPattern);
    }
  });
});
