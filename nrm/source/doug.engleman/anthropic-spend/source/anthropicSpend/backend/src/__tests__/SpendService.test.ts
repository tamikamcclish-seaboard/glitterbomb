// Verifies: SPEC.md F32, SC-4, NF9 — DST-aware timezone bucketing via Luxon IANA tz
// Verifies: PLAN.md §4.3 — time zone switch produces correct calendar-day assignment
// Verifies: PLAN.md §6.1 — unit tests for SpendService.bucketByDay()

import { describe, test, expect } from 'vitest';
import { bucketByDay } from '../services/SpendService.js';
import { SpendRecord } from '../types/index.js';

// ── DST boundary tests ───────────────────────────────────────────────────────
// America/Chicago springs forward on 2025-03-09 at 02:00 CST → clocks jump to 03:00 CDT
// This means UTC 08:00 is the DST switchover boundary (UTC offset changes from -6 to -5)
// America/Chicago falls back on 2025-11-02 at 02:00 CDT → clocks fall to 01:00 CST
// CDT is UTC-5, so UTC 07:00 = 02:00 CDT; after fall-back UTC 07:00 = 01:00 CST → still 2025-11-02
// But UTC 06:59 = 01:59 CDT = 2025-11-01 (before midnight) → 2025-11-01

describe('bucketByDay — DST boundary', () => {
  // ── Spring forward: 2025-03-09, America/Chicago ──────────────────────────
  // Spring-forward: 2025-03-09 02:00 CST → 03:00 CDT (UTC-6 → UTC-5). DST at 08:00 UTC.
  // CST midnight (00:00) = UTC 06:00. Timestamps straddling 06:00Z cross the calendar date.
  // 05:59 UTC = 23:59 CST → 2025-03-08 (last minute of March 8 in CT)
  // 06:01 UTC = 00:01 CST → 2025-03-09 (first minute of March 9 in CT, before 08:00Z spring)

  test('2025-03-09 spring-forward: record at 05:59Z (23:59 CST) lands on 2025-03-08 CT', () => {
    // Arrange
    const records: SpendRecord[] = [{
      keyId: 'key1', displayName: null,
      timestamp: '2025-03-09T05:59:00Z', spendUsd: 5.00,
    }];
    // Act
    const buckets = bucketByDay(records, 'America/Chicago');
    // Assert — UTC 05:59 = 23:59 CST = last minute of March 8 in Central Time
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-03-08');
  });

  test('2025-03-09 spring-forward: record at 06:01Z (00:01 CST) lands on 2025-03-09 CT', () => {
    // Arrange
    const records: SpendRecord[] = [{
      keyId: 'key1', displayName: null,
      timestamp: '2025-03-09T06:01:00Z', spendUsd: 5.00,
    }];
    // Act
    const buckets = bucketByDay(records, 'America/Chicago');
    // Assert — UTC 06:01 = 00:01 CST = first minute of March 9; before spring-forward (08:00Z)
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-03-09');
  });

  // ── Fall back: 2025-11-02, America/Chicago ────────────────────────────────
  // Fall-back: 2025-11-02 02:00 CDT → 01:00 CST (UTC-5 → UTC-6). DST at 07:00 UTC.
  // CDT midnight (00:00) = UTC 05:00. Timestamps straddling 05:00Z cross the calendar date.
  // 04:59 UTC = 23:59 CDT → 2025-11-01 (last minute of Nov 1 in CT, CDT territory)
  // 05:01 UTC = 00:01 CDT → 2025-11-02 (first minute of Nov 2 in CT, before fall-back at 07:00Z)

  test('2025-11-02 fall-back: record at 04:59Z (23:59 CDT) lands on 2025-11-01 CT', () => {
    // Arrange
    const records: SpendRecord[] = [{
      keyId: 'key1', displayName: null,
      timestamp: '2025-11-02T04:59:00Z', spendUsd: 3.00,
    }];
    // Act
    const buckets = bucketByDay(records, 'America/Chicago');
    // Assert — UTC 04:59 = 23:59 CDT = last minute of November 1 in Central Time
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-11-01');
  });

  test('2025-11-02 fall-back: record at 05:01Z (00:01 CDT) lands on 2025-11-02 CT', () => {
    // Arrange
    const records: SpendRecord[] = [{
      keyId: 'key1', displayName: null,
      timestamp: '2025-11-02T05:01:00Z', spendUsd: 3.00,
    }];
    // Act
    const buckets = bucketByDay(records, 'America/Chicago');
    // Assert — UTC 05:01 = 00:01 CDT = first minute of November 2; before fall-back (07:00Z)
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-11-02');
  });

  // ── UTC tz — no DST shift, timestamp date preserved ──────────────────────

  test('UTC tz: record at 2025-03-09T07:30Z stays on 2025-03-09 UTC', () => {
    // Arrange
    const records: SpendRecord[] = [{
      keyId: 'key1', displayName: null,
      timestamp: '2025-03-09T07:30:00Z', spendUsd: 10.00,
    }];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert — UTC has no DST; 07:30Z is still March 9
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-03-09');
  });
});

// ── Aggregation tests ────────────────────────────────────────────────────────

describe('bucketByDay — aggregation', () => {
  test('aggregates multiple keys into byKey record', () => {
    // Arrange
    const records: SpendRecord[] = [
      { keyId: 'key1', displayName: null, timestamp: '2025-01-15T12:00:00Z', spendUsd: 10 },
      { keyId: 'key2', displayName: null, timestamp: '2025-01-15T14:00:00Z', spendUsd: 5 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert
    expect(buckets).toHaveLength(1);
    expect(buckets[0].totalSpendUsd).toBeCloseTo(15);
    expect(buckets[0].byKey['key1']).toBeCloseTo(10);
    expect(buckets[0].byKey['key2']).toBeCloseTo(5);
  });

  test('sums multiple records for the same key on the same day', () => {
    // Arrange — two records for key1 on the same day
    const records: SpendRecord[] = [
      { keyId: 'key1', displayName: null, timestamp: '2025-01-15T06:00:00Z', spendUsd: 3 },
      { keyId: 'key1', displayName: null, timestamp: '2025-01-15T18:00:00Z', spendUsd: 7 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert — one bucket, key1 = 10, totalSpendUsd = 10
    expect(buckets).toHaveLength(1);
    expect(buckets[0].byKey['key1']).toBeCloseTo(10);
    expect(buckets[0].totalSpendUsd).toBeCloseTo(10);
  });

  test('returns buckets sorted ascending by date', () => {
    // Arrange — records in descending order
    const records: SpendRecord[] = [
      { keyId: 'k', displayName: null, timestamp: '2025-01-20T12:00:00Z', spendUsd: 1 },
      { keyId: 'k', displayName: null, timestamp: '2025-01-10T12:00:00Z', spendUsd: 2 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert — earliest date first
    expect(buckets).toHaveLength(2);
    expect(buckets[0].date).toBe('2025-01-10');
    expect(buckets[1].date).toBe('2025-01-20');
  });

  test('separates records onto different bucket dates', () => {
    // Arrange
    const records: SpendRecord[] = [
      { keyId: 'k', displayName: null, timestamp: '2025-01-10T12:00:00Z', spendUsd: 2 },
      { keyId: 'k', displayName: null, timestamp: '2025-01-11T12:00:00Z', spendUsd: 4 },
      { keyId: 'k', displayName: null, timestamp: '2025-01-12T12:00:00Z', spendUsd: 6 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert
    expect(buckets).toHaveLength(3);
    expect(buckets[0].totalSpendUsd).toBeCloseTo(2);
    expect(buckets[1].totalSpendUsd).toBeCloseTo(4);
    expect(buckets[2].totalSpendUsd).toBeCloseTo(6);
  });

  test('empty records returns empty array', () => {
    // Act & Assert
    expect(bucketByDay([], 'America/Chicago')).toEqual([]);
  });

  test('single record produces one bucket with correct date and spend', () => {
    // Arrange
    const records: SpendRecord[] = [
      { keyId: 'solo', displayName: 'Solo Key', timestamp: '2025-06-01T00:00:00Z', spendUsd: 42.5 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert
    expect(buckets).toHaveLength(1);
    expect(buckets[0].date).toBe('2025-06-01');
    expect(buckets[0].totalSpendUsd).toBeCloseTo(42.5);
    expect(buckets[0].byKey['solo']).toBeCloseTo(42.5);
  });

  test('byKey does not include keys with no spend on that day', () => {
    // Arrange — key1 has spend on day 1, key2 on day 2
    const records: SpendRecord[] = [
      { keyId: 'key1', displayName: null, timestamp: '2025-02-01T12:00:00Z', spendUsd: 5 },
      { keyId: 'key2', displayName: null, timestamp: '2025-02-02T12:00:00Z', spendUsd: 8 },
    ];
    // Act
    const buckets = bucketByDay(records, 'UTC');
    // Assert — day 1 bucket has only key1; day 2 bucket has only key2
    expect(Object.keys(buckets[0].byKey)).toEqual(['key1']);
    expect(Object.keys(buckets[1].byKey)).toEqual(['key2']);
  });
});
