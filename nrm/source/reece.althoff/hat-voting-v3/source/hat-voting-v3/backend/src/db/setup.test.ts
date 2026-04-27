/**
 * Unit tests for db/setup.ts and db/queries.ts
 *
 * Strategy: vi.hoisted() sets SQLITE_PATH to a real temp file BEFORE setup.ts
 * evaluates its module-level code (which captures the path at load time).
 * Each test gets a fresh DB: closeDb() + delete file + setupDb().
 *
 * NOTE: ':memory:' cannot be used here because setup.ts wraps the path in
 * path.resolve(), which produces an invalid Windows file path from ':memory:'.
 */

import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// vi.hoisted runs before ANY static import in this file, so setup.ts will
// capture SQLITE_PATH = TEST_DB_RELATIVE when it first evaluates.
vi.hoisted(() => {
  process.env.SQLITE_PATH = './test-hat-voting.db';
});

import { setupDb, closeDb, getDb } from './setup';
import { getSettings, getAppState, getPreviousWinnerNames } from './queries';

// Absolute path used for file cleanup between tests
const TEST_DB_FILE = path.resolve('./test-hat-voting.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();   // sets _db = null
  cleanFile(); // delete any previous test DB file
  setupDb();   // open fresh DB at TEST_DB_FILE and seed defaults
});

afterEach(() => {
  closeDb();
  cleanFile();
});

// ---------------------------------------------------------------------------
// 1. Tables are created
// ---------------------------------------------------------------------------
describe('setupDb() — table creation', () => {
  it('creates all 6 expected tables', () => {
    const db = getDb();
    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    const names = rows.map((r) => r.name);

    expect(names).toContain('settings');
    expect(names).toContain('participants');
    expect(names).toContain('drawn');
    expect(names).toContain('categories');
    expect(names).toContain('votes');
    expect(names).toContain('history');
  });
});

// ---------------------------------------------------------------------------
// 2 & 3. Default seed data
// ---------------------------------------------------------------------------
describe('setupDb() — seed data', () => {
  it('seeds exactly 5 default settings rows', () => {
    const db = getDb();
    const count = (
      db.prepare('SELECT COUNT(*) as cnt FROM settings').get() as { cnt: number }
    ).cnt;
    expect(count).toBe(5);
  });

  it('seeds correct default setting values', () => {
    const db = getDb();
    const rows = db
      .prepare('SELECT key, value FROM settings')
      .all() as { key: string; value: string }[];
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    expect(map.current_week).toBe('1');
    expect(map.voting_open).toBe('0');
    expect(map.winners_announced).toBe('0');
    expect(map.voting_mode).toBe('cant_self_vote');
    expect(map.exclude_previous_winners).toBe('0');
  });

  it('seeds exactly 2 default categories', () => {
    const db = getDb();
    const count = (
      db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }
    ).cnt;
    expect(count).toBe(2);
  });

  it('seeds the correct default category names', () => {
    const db = getDb();
    const rows = db
      .prepare('SELECT name FROM categories ORDER BY id')
      .all() as { name: string }[];
    const names = rows.map((r) => r.name);

    expect(names).toContain('Best Problem Framing / Business Judgement');
    expect(names).toContain('Strongest Ownership & Intent');
  });
});

// ---------------------------------------------------------------------------
// 4. Idempotency — calling setupDb() twice must not duplicate seed data
// ---------------------------------------------------------------------------
describe('setupDb() — idempotency', () => {
  it('calling setupDb() twice does not duplicate settings rows', () => {
    setupDb(); // second call; beforeEach already ran it once
    const db = getDb();
    const count = (
      db.prepare('SELECT COUNT(*) as cnt FROM settings').get() as { cnt: number }
    ).cnt;
    expect(count).toBe(5);
  });

  it('calling setupDb() twice does not duplicate category rows', () => {
    setupDb();
    const db = getDb();
    const count = (
      db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }
    ).cnt;
    expect(count).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// 5. getSettings() — typed return values
// ---------------------------------------------------------------------------
describe('getSettings()', () => {
  it('current_week is the number 1 (not string "1")', () => {
    const s = getSettings();
    expect(s.current_week).toBe(1);
    expect(typeof s.current_week).toBe('number');
  });

  it('voting_open is boolean false (not string "0")', () => {
    const s = getSettings();
    expect(s.voting_open).toBe(false);
    expect(typeof s.voting_open).toBe('boolean');
  });

  it('winners_announced is boolean false', () => {
    const s = getSettings();
    expect(s.winners_announced).toBe(false);
    expect(typeof s.winners_announced).toBe('boolean');
  });

  it('voting_mode is "cant_self_vote"', () => {
    expect(getSettings().voting_mode).toBe('cant_self_vote');
  });

  it('exclude_previous_winners is boolean false', () => {
    const s = getSettings();
    expect(s.exclude_previous_winners).toBe(false);
    expect(typeof s.exclude_previous_winners).toBe('boolean');
  });
});

// ---------------------------------------------------------------------------
// 6. getAppState() — composite shape
// ---------------------------------------------------------------------------
describe('getAppState()', () => {
  it('returns an object with all 6 keys', () => {
    const state = getAppState();
    expect(state).toHaveProperty('settings');
    expect(state).toHaveProperty('participants');
    expect(state).toHaveProperty('drawn');
    expect(state).toHaveProperty('categories');
    expect(state).toHaveProperty('votes');
    expect(state).toHaveProperty('history');
  });

  it('participants, drawn, votes, and history are empty arrays on a fresh DB', () => {
    const { participants, drawn, votes, history } = getAppState();
    expect(participants).toEqual([]);
    expect(drawn).toEqual([]);
    expect(votes).toEqual([]);
    expect(history).toEqual([]);
  });

  it('categories has 2 items', () => {
    expect(getAppState().categories).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// 7. getPreviousWinnerNames() — empty history
// ---------------------------------------------------------------------------
describe('getPreviousWinnerNames()', () => {
  it('returns an empty Set when there is no history', () => {
    const winners = getPreviousWinnerNames();
    expect(winners).toBeInstanceOf(Set);
    expect(winners.size).toBe(0);
  });

  // -------------------------------------------------------------------------
  // 8. Winner names from history JSON
  // -------------------------------------------------------------------------
  it('returns all winner names parsed from history results JSON', () => {
    const db = getDb();
    const results = JSON.stringify({
      'Best Problem Framing / Business Judgement': { winner: 'Alice Johnson' },
      'Strongest Ownership & Intent': { winner: 'Carol White' },
    });
    db
      .prepare('INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)')
      .run(1, '["Alice Johnson","Carol White"]', results);

    const winners = getPreviousWinnerNames();
    expect(winners.has('Alice Johnson')).toBe(true);
    expect(winners.has('Carol White')).toBe(true);
  });

  it('handles malformed history JSON without throwing', () => {
    const db = getDb();
    db
      .prepare('INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)')
      .run(1, '[]', 'NOT_VALID_JSON');

    expect(() => getPreviousWinnerNames()).not.toThrow();
  });

  // -------------------------------------------------------------------------
  // 9. manual_previous_winner participants
  // -------------------------------------------------------------------------
  it('includes participants with manual_previous_winner = 1', () => {
    const db = getDb();
    db
      .prepare(
        'INSERT INTO participants (entra_id, name, in_hat, manual_previous_winner) VALUES (?, ?, ?, ?)',
      )
      .run('entra-001', 'Bob Smith', 1, 1);

    const winners = getPreviousWinnerNames();
    expect(winners.has('Bob Smith')).toBe(true);
  });

  it('does not include participants with manual_previous_winner = 0', () => {
    const db = getDb();
    db
      .prepare(
        'INSERT INTO participants (entra_id, name, in_hat, manual_previous_winner) VALUES (?, ?, ?, ?)',
      )
      .run('entra-002', 'Dave Regular', 1, 0);

    const winners = getPreviousWinnerNames();
    expect(winners.has('Dave Regular')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 10. foreign_keys pragma — ON DELETE CASCADE
// ---------------------------------------------------------------------------
describe('foreign_keys pragma', () => {
  it('deleting a category cascades to delete its associated votes', () => {
    const db = getDb();

    // Insert a test category beyond the 4 defaults
    db.prepare("INSERT INTO categories (name) VALUES ('Cascade Test')").run();
    const cat = db
      .prepare("SELECT id FROM categories WHERE name = 'Cascade Test'")
      .get() as { id: number };

    // Insert a vote referencing the new category
    db
      .prepare(
        'INSERT INTO votes (category_id, voter_name, voted_for_name) VALUES (?, ?, ?)',
      )
      .run(cat.id, 'Voter A', 'Voter B');

    // Confirm the vote exists before deletion
    const before = db
      .prepare('SELECT id FROM votes WHERE category_id = ?')
      .get(cat.id);
    expect(before).toBeDefined();

    // Delete the category — should cascade
    db.prepare('DELETE FROM categories WHERE id = ?').run(cat.id);

    // Vote must be gone
    const after = db
      .prepare('SELECT id FROM votes WHERE category_id = ?')
      .get(cat.id);
    expect(after).toBeUndefined();
  });
});
