import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { CacheError } from '../types/index.js';

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'cache.db');
const JSON_PATH = path.join(DATA_DIR, 'cache.json');

// Ensure data dir exists
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

type Driver = 'sqlite' | 'json';

let driver: Driver = (process.env.CACHE_DRIVER as Driver) ?? 'sqlite';
let db: any = null;

// Try SQLite first
if (driver === 'sqlite') {
  try {
    const Database = require('better-sqlite3');
    db = new Database(DB_PATH);
    db.exec(`CREATE TABLE IF NOT EXISTS cache_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cache_key TEXT UNIQUE NOT NULL,
      fetched_at TEXT NOT NULL,
      window_start TEXT NOT NULL,
      window_end TEXT NOT NULL,
      response_json TEXT NOT NULL
    )`);
  } catch (err) {
    console.warn('[CacheService] better-sqlite3 unavailable, falling back to JSON cache:', (err as Error).message);
    driver = 'json';
    db = null;
  }
}

export function buildCacheKey(endpoint: string, start: string, end: string): string {
  return crypto.createHash('sha256').update(endpoint + start + end).digest('hex');
}

function readJsonCache(): Record<string, any> {
  if (!fs.existsSync(JSON_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')); } catch { return {}; }
}

function writeJsonCache(data: Record<string, any>): void {
  fs.writeFileSync(JSON_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getCache(cacheKey: string, ttlSeconds: number): unknown | null {
  try {
    if (driver === 'sqlite' && db) {
      const row = db.prepare('SELECT * FROM cache_entries WHERE cache_key = ?').get(cacheKey) as any;
      if (!row) return null;
      const age = (Date.now() - new Date(row.fetched_at).getTime()) / 1000;
      if (age > ttlSeconds) return null;
      return JSON.parse(row.response_json);
    } else {
      const store = readJsonCache();
      const entry = store[cacheKey];
      if (!entry) return null;
      const age = (Date.now() - new Date(entry.fetchedAt).getTime()) / 1000;
      if (age > ttlSeconds) return null;
      return entry.data;
    }
  } catch {
    return null;
  }
}

export function setCache(cacheKey: string, windowStart: string, windowEnd: string, data: unknown): void {
  try {
    const fetchedAt = new Date().toISOString();
    if (driver === 'sqlite' && db) {
      db.prepare(`INSERT OR REPLACE INTO cache_entries (cache_key, fetched_at, window_start, window_end, response_json) VALUES (?, ?, ?, ?, ?)`)
        .run(cacheKey, fetchedAt, windowStart, windowEnd, JSON.stringify(data));
    } else {
      const store = readJsonCache();
      store[cacheKey] = { fetchedAt, windowStart, windowEnd, data };
      writeJsonCache(store);
    }
  } catch (err) {
    throw new CacheError('Failed to write to cache', 'CACHE_WRITE_FAILED');
  }
}

export function invalidateCache(cacheKey: string): void {
  try {
    if (driver === 'sqlite' && db) {
      db.prepare('DELETE FROM cache_entries WHERE cache_key = ?').run(cacheKey);
    } else {
      const store = readJsonCache();
      delete store[cacheKey];
      writeJsonCache(store);
    }
  } catch {
    // Non-fatal — cache invalidation failure is logged but not thrown
    console.warn('[CacheService] Failed to invalidate cache key:', cacheKey);
  }
}
