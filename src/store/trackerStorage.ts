import type { SOWRecord } from '../types';

// ─────────────────────────────────────────────────────────────
// Schema versioning
// ─────────────────────────────────────────────────────────────

/**
 * Bump this number whenever the shape of PersistedState changes in a
 * backward-incompatible way. Add a corresponding entry to MIGRATIONS.
 */
export const CURRENT_VERSION = 1;

export const STORAGE_KEY = 'glitterbomb_tracker';

// ─────────────────────────────────────────────────────────────
// Persisted envelope
// ─────────────────────────────────────────────────────────────

export interface PersistedState {
  /** Schema version. Used to select the right migration path. */
  version: number;
  projects: SOWRecord[];
  /** ISO datetime of the last successful save. */
  savedAt: string;
}

// ─────────────────────────────────────────────────────────────
// Migration registry
// ─────────────────────────────────────────────────────────────

/**
 * Each entry migrates data FROM the keyed version TO the next.
 * Example: MIGRATIONS[1] takes a v1 payload and returns a v2 payload.
 *
 * Add new entries here when CURRENT_VERSION is bumped.
 */
type MigrationFn = (raw: unknown) => unknown;

const MIGRATIONS: Record<number, MigrationFn> = {
  // v1 → v2 placeholder (not yet needed)
  // 1: (raw) => { return { ...(raw as PersistedState), newField: 'default' }; },
};

function migrate(raw: unknown, fromVersion: number): PersistedState {
  let state = raw;
  let version = fromVersion;

  while (version < CURRENT_VERSION) {
    const fn = MIGRATIONS[version];
    if (!fn) {
      // No migration registered — skip ahead (data may be partially incompatible)
      console.warn(
        `[trackerStorage] No migration registered for v${version}→v${version + 1}. Skipping.`,
      );
    } else {
      state = fn(state);
    }
    version += 1;
  }

  return state as PersistedState;
}

// ─────────────────────────────────────────────────────────────
// Validation guard
// ─────────────────────────────────────────────────────────────

function isValidEnvelope(value: unknown): value is PersistedState {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj['version'] === 'number' &&
    Array.isArray(obj['projects']) &&
    typeof obj['savedAt'] === 'string'
  );
}

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

/**
 * Loads tracker state from localStorage.
 *
 * - Returns `null` when no persisted state exists.
 * - Automatically migrates older schema versions.
 * - Returns `null` (and logs a warning) if the stored JSON is corrupt.
 */
export function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);

    if (!isValidEnvelope(parsed)) {
      console.warn('[trackerStorage] Stored data failed validation. Discarding.');
      return null;
    }

    if (parsed.version < CURRENT_VERSION) {
      console.info(
        `[trackerStorage] Migrating schema v${parsed.version} → v${CURRENT_VERSION}.`,
      );
      const migrated = migrate(parsed, parsed.version);
      // Immediately persist the migrated state so next load is clean.
      saveState(migrated.projects);
      return migrated;
    }

    if (parsed.version > CURRENT_VERSION) {
      console.warn(
        `[trackerStorage] Stored schema v${parsed.version} is newer than code v${CURRENT_VERSION}. Loading anyway.`,
      );
    }

    return parsed;
  } catch (err) {
    console.error('[trackerStorage] Failed to parse stored state:', err);
    return null;
  }
}

/**
 * Writes the current projects array to localStorage under the versioned
 * envelope. Safe to call on every state change (serialisation is cheap
 * relative to UI render cycles).
 */
export function saveState(projects: Project[]): void {
  try {
    const envelope: PersistedState = {
      version: CURRENT_VERSION,
      projects,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch (err) {
    // Quota exceeded or private-browsing restriction — degrade silently.
    console.error('[trackerStorage] Failed to save state:', err);
  }
}

/**
 * Removes all persisted tracker state from localStorage.
 * Call this before seeding to guarantee a clean slate.
 */
export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Returns metadata about the currently stored envelope without
 * deserialising the full project graph. Useful for debug panels.
 */
export function getStorageMeta(): { version: number; savedAt: string; projectCount: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      version: parsed.version ?? -1,
      savedAt: parsed.savedAt ?? '',
      projectCount: parsed.projects?.length ?? 0,
    };
  } catch {
    return null;
  }
}
