// Verifies: SPEC.md F3 — API responses cached; cache invalidated on Refresh or TTL expiry
// Verifies: PLAN.md §2.2 — CacheService buildCacheKey, get, set, invalidate

// Force json driver BEFORE the module is imported (vi.hoisted runs before all imports)
vi.hoisted(() => {
  process.env.CACHE_DRIVER = 'json';
});

import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import path from 'path';
import fs from 'fs';
import { buildCacheKey, getCache, setCache, invalidateCache } from '../services/CacheService.js';

// JSON cache file is written to backend/data/cache.json (relative to src/services/__dirname)
// From src/__tests__/ -> ../../data/cache.json
const JSON_CACHE_PATH = path.join(__dirname, '../../data', 'cache.json');

function clearJsonCache(): void {
  if (fs.existsSync(JSON_CACHE_PATH)) {
    fs.writeFileSync(JSON_CACHE_PATH, '{}', 'utf8');
  }
}

describe('CacheService (json driver)', () => {
  beforeEach(() => {
    clearJsonCache();
    vi.useRealTimers();
  });

  afterAll(() => {
    clearJsonCache();
    vi.useRealTimers();
  });

  // ── buildCacheKey() ─────────────────────────────────────────────────────────

  describe('buildCacheKey()', () => {
    it('returns consistent SHA-256 hex for same inputs', () => {
      // Arrange & Act
      const key1 = buildCacheKey('/v1/usage', '2024-01-01', '2024-01-31');
      const key2 = buildCacheKey('/v1/usage', '2024-01-01', '2024-01-31');
      // Assert
      expect(key1).toBe(key2);
      expect(key1).toHaveLength(64); // SHA-256 hex output is always 64 characters
    });

    it('returns different values for different inputs', () => {
      // Arrange & Act
      const key1 = buildCacheKey('/v1/usage', '2024-01-01', '2024-01-31');
      const key2 = buildCacheKey('/v1/usage', '2024-02-01', '2024-02-28');
      // Assert
      expect(key1).not.toBe(key2);
    });
  });

  // ── setCache() + getCache() round-trip ──────────────────────────────────────

  describe('setCache() + getCache()', () => {
    it('stored data can be retrieved (round-trip)', () => {
      // Arrange
      const cacheKey = buildCacheKey('/v1/usage', '2024-01-01', '2024-01-31');
      const data = [{ date: '2024-01-01', totalSpendUsd: 1.5, byKey: {} }];
      // Act
      setCache(cacheKey, '2024-01-01', '2024-01-31', data);
      const result = getCache(cacheKey, 3600);
      // Assert
      expect(result).toEqual(data);
    });

    it('returns null on cache miss', () => {
      const result = getCache('no-such-cache-key-xyz-123', 3600);
      expect(result).toBeNull();
    });

    it('returns null when TTL is expired', () => {
      // Arrange — set cache with real current time as fetchedAt
      const cacheKey = buildCacheKey('/v1/ttl-test', '2024-03-01', '2024-03-31');
      setCache(cacheKey, '2024-03-01', '2024-03-31', { value: 'stale' });
      // Advance system clock by 2 hours (7200 s) — past a 3600-s TTL
      vi.useFakeTimers();
      vi.setSystemTime(new Date(Date.now() + 7200 * 1000));
      // Act
      const result = getCache(cacheKey, 3600);
      // Assert
      expect(result).toBeNull();
    });
  });

  // ── invalidateCache() ───────────────────────────────────────────────────────

  describe('invalidateCache()', () => {
    it('removes entry so subsequent getCache() returns null', () => {
      // Arrange
      const cacheKey = buildCacheKey('/v1/usage', '2024-04-01', '2024-04-30');
      setCache(cacheKey, '2024-04-01', '2024-04-30', { value: 'to be removed' });
      expect(getCache(cacheKey, 3600)).not.toBeNull();
      // Act
      invalidateCache(cacheKey);
      // Assert
      expect(getCache(cacheKey, 3600)).toBeNull();
    });
  });
});
