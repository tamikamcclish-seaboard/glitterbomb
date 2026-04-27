import axios from 'axios';
import { DateTime } from 'luxon';
import { SpendRecord, DailyBucket, AnthropicUsageRecord } from '../types/index.js';
import { AuthService } from './AuthService.js';
import { buildCacheKey, getCache, setCache, invalidateCache } from './CacheService.js';
import { sanitize } from '../middleware/sanitize.js';

const TTL = parseInt(process.env.CACHE_TTL ?? '3600', 10);
const MAX_PAGES = 10;
const ANTHROPIC_BASE = 'https://api.anthropic.com';

// Map Anthropic raw records to normalized SpendRecord[]
function mapRecords(raw: AnthropicUsageRecord[]): SpendRecord[] {
  return raw.map(r => ({
    keyId: r.api_key_id,
    displayName: r.api_key_name ?? null,
    timestamp: r.timestamp,
    spendUsd: r.cost_usd,
  }));
}

// Core time-zone bucketing — uses Luxon IANA tz, NO fixed-offset math
export function bucketByDay(records: SpendRecord[], tz: string): DailyBucket[] {
  const buckets = new Map<string, DailyBucket>();

  for (const r of records) {
    const localDate = DateTime.fromISO(r.timestamp, { zone: 'UTC' })
      .setZone(tz)
      .toISODate()!;

    if (!buckets.has(localDate)) {
      buckets.set(localDate, { date: localDate, totalSpendUsd: 0, byKey: {} });
    }
    const bucket = buckets.get(localDate)!;
    bucket.totalSpendUsd += r.spendUsd;
    bucket.byKey[r.keyId] = (bucket.byKey[r.keyId] ?? 0) + r.spendUsd;
  }

  return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
}

// Fetch from Anthropic with cursor-based pagination
async function fetchFromAnthropic(start: string, end: string): Promise<SpendRecord[]> {
  const key = AuthService.getKey();
  const headers = {
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    'anthropic-beta': 'billing-usage-2025-01-01',
  };

  const allRecords: AnthropicUsageRecord[] = [];
  let pageToken: string | undefined;
  let pageCount = 0;

  do {
    const params: Record<string, string> = { start_time: start, end_time: end };
    if (pageToken) params.page_token = pageToken;

    try {
      const resp = await axios.get(`${ANTHROPIC_BASE}/v1/organizations/cost_report`, {
        headers,
        params,
        timeout: 30000,
      });

      const data = resp.data;
      const records: AnthropicUsageRecord[] = Array.isArray(data) ? data : (data.data ?? []);
      allRecords.push(...records);
      pageToken = data.next_page_token ?? undefined;
      pageCount++;
    } catch (err: unknown) {
      const axiosErr = err as { message?: string; response?: { status?: number } };
      const safeMsg = sanitize(axiosErr.message ?? 'Unknown error');
      throw Object.assign(new Error(`Anthropic API error: ${safeMsg}`), {
        name: 'AnthropicApiError',
        code: 'ANTHROPIC_API_ERROR',
        status: axiosErr.response?.status,
      });
    }
  } while (pageToken && pageCount < MAX_PAGES);

  return mapRecords(allRecords);
}

// Load demo mock data
function loadMockData(): SpendRecord[] {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mockData = require('../mock/mockData.json') as { records: SpendRecord[] };
  return mockData.records;
}

export const SpendService = {
  async getSpend(start: string, end: string, tz: string): Promise<DailyBucket[]> {
    if (process.env.DEMO_MODE === 'true') {
      const all = loadMockData();
      const filtered = all.filter(r => {
        const utcDate = r.timestamp.slice(0, 10);
        return utcDate >= start && utcDate <= end;
      });
      return bucketByDay(filtered, tz);
    }

    const cacheKey = buildCacheKey('/cost_report', start, end);
    const cached = getCache(cacheKey, TTL);
    if (cached) {
      return bucketByDay(cached as SpendRecord[], tz);
    }

    const records = await fetchFromAnthropic(start, end);
    setCache(cacheKey, start, end, records);
    return bucketByDay(records, tz);
  },

  async getKeySummaries(start: string, end: string, tz: string): Promise<Record<string, number>> {
    const buckets = await this.getSpend(start, end, tz);
    const keyTotals: Record<string, number> = {};
    for (const b of buckets) {
      for (const [keyId, spend] of Object.entries(b.byKey)) {
        keyTotals[keyId] = (keyTotals[keyId] ?? 0) + (spend as number);
      }
    }
    return keyTotals;
  },

  async refresh(start: string, end: string, tz: string): Promise<DailyBucket[]> {
    if (process.env.DEMO_MODE !== 'true') {
      const cacheKey = buildCacheKey('/cost_report', start, end);
      invalidateCache(cacheKey);
    }
    return this.getSpend(start, end, tz);
  },
};

