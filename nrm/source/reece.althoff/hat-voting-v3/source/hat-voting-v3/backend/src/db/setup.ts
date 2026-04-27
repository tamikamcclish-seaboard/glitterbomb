import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const SQLITE_PATH = process.env.SQLITE_PATH ?? './data/hat-voting.db';

// Ensure the data directory exists
const dbDir = path.dirname(path.resolve(SQLITE_PATH));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(path.resolve(SQLITE_PATH));
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
  }
  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

const DEFAULT_CATEGORIES = [
  'Best Problem Framing / Business Judgement',
  'Strongest Ownership & Intent',
];

const DEFAULT_SETTINGS: Record<string, string> = {
  current_week: '1',
  voting_open: '0',
  winners_announced: '0',
  voting_mode: 'cant_self_vote',
  exclude_previous_winners: '0',
};

export function setupDb(): void {
  const db = getDb();

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS participants (
      id                     INTEGER PRIMARY KEY AUTOINCREMENT,
      entra_id               TEXT    UNIQUE NOT NULL,
      name                   TEXT    NOT NULL,
      in_hat                 INTEGER NOT NULL DEFAULT 1,
      manual_previous_winner INTEGER NOT NULL DEFAULT 0
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_name_ci
      ON participants (name COLLATE NOCASE);

    CREATE TABLE IF NOT EXISTS drawn (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_name TEXT    NOT NULL,
      draw_order       INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT    UNIQUE NOT NULL
        CHECK(LENGTH(TRIM(name)) >= 1 AND LENGTH(name) <= 100)
    );

    CREATE TABLE IF NOT EXISTS votes (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id    INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      voter_name     TEXT    NOT NULL,
      voted_for_name TEXT    NOT NULL,
      UNIQUE(category_id, voter_name)
    );

    CREATE INDEX IF NOT EXISTS idx_votes_category ON votes (category_id);
    CREATE INDEX IF NOT EXISTS idx_votes_voter    ON votes (voter_name);

    CREATE TABLE IF NOT EXISTS history (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      week        INTEGER NOT NULL,
      drawn_names TEXT    NOT NULL,
      results     TEXT    NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_history_week ON history (week);

    CREATE TABLE IF NOT EXISTS super_users (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT    UNIQUE NOT NULL
        CHECK(LENGTH(TRIM(email)) >= 3 AND LENGTH(email) <= 254)
    );
  `);

  // Migration: add email column if not present (safe to run repeatedly)
  try {
    db.exec(`ALTER TABLE participants ADD COLUMN email TEXT`);
  } catch {
    // Column already exists — ignore
  }

  // Seed default settings if empty
  const settingCount = (db.prepare('SELECT COUNT(*) as cnt FROM settings').get() as { cnt: number }).cnt;
  if (settingCount === 0) {
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    const seedSettings = db.transaction(() => {
      for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        insertSetting.run(key, value);
      }
    });
    seedSettings();
  }

  // Seed default categories if empty
  const catCount = (db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }).cnt;
  if (catCount === 0) {
    const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
    const seedCategories = db.transaction(() => {
      for (const cat of DEFAULT_CATEGORIES) {
        insertCategory.run(cat);
      }
    });
    seedCategories();
  }
}
