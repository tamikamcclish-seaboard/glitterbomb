import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.DB_PATH ?? "./data/exercises.db";

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");

function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS exercises (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      coordinator   TEXT NOT NULL DEFAULT '',
      start_date    TEXT NOT NULL DEFAULT '',
      end_date      TEXT NOT NULL DEFAULT '',
      ready_by_date TEXT NOT NULL DEFAULT '',
      notes         TEXT NOT NULL DEFAULT '',
      plan_data     TEXT NOT NULL DEFAULT '{}',
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  console.log(`Database initialized at ${DB_PATH}`);
}

export { db, initDb };
