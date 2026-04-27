// Anthropic API raw record (shape TBD pending OQ-1 confirmation)
export interface AnthropicUsageRecord {
  api_key_id: string;       // masked key ID from Anthropic
  api_key_name?: string;    // human-readable name (OQ-3: may be absent)
  timestamp: string;        // ISO 8601 UTC
  cost_usd: number;
  model?: string;           // from usage_report endpoint
}

// Normalized spend record (post-mapping, stored in cache)
export interface SpendRecord {
  keyId: string;
  displayName: string | null;
  timestamp: string;        // ISO 8601 UTC — never modified
  spendUsd: number;
}

// tz-bucketed daily aggregate (returned to frontend)
export interface DailyBucket {
  date: string;                      // "YYYY-MM-DD" in selected tz
  totalSpendUsd: number;
  byKey: Record<string, number>;     // keyId -> spend
}

// Group (stored in groups.json)
export interface Group {
  id: string;        // UUID v4
  name: string;
  createdAt: string; // ISO 8601 UTC
}

// API key enriched with group + spend (returned by /api/keys)
export interface ApiKey {
  id: string;              // masked ID from Anthropic
  displayName: string | null;
  groupId: string | null;
  groupName: string | null;
  spendUsd: number;        // for current window
}

// API key setup response (frontend never sees the raw key)
export interface AuthStatus {
  masked: string;          // "••••xK7f"
  valid: boolean;
  source: 'manual' | 'keyring';
}

// SQLite cache row
export interface CacheEntry {
  id: number;
  cacheKey: string;
  fetchedAt: string;       // ISO 8601 UTC
  windowStart: string;
  windowEnd: string;
  responseJson: string;
}

// groups.json file structure
export interface GroupsConfig {
  groups: Group[];
  keyAssignments: Record<string, string | null>; // keyId -> groupId | null
}

export type TzOption = 'UTC' | 'America/Chicago';
export type CacheDriver = 'sqlite' | 'json';

export class AuthError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export class KeyringError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'KeyringError';
  }
}

export class AnthropicApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'AnthropicApiError';
  }
}

export class CacheError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'CacheError';
  }
}

export class GroupError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'GroupError';
  }
}
