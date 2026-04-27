import { getDb } from './setup';
import type { Settings, VotingMode, Participant, DrawnEntry, Category, Vote, HistoryEntry, AppState } from '../types';

export function getSettings(): Settings {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
  return {
    current_week: parseInt(map.current_week, 10),
    voting_open: map.voting_open === '1',
    winners_announced: map.winners_announced === '1',
    voting_mode: map.voting_mode as VotingMode,
    exclude_previous_winners: map.exclude_previous_winners === '1',
  };
}

export function setSetting(key: string, value: string): void {
  getDb().prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
}

export function getParticipants(): Participant[] {
  return getDb().prepare('SELECT * FROM participants ORDER BY name COLLATE NOCASE ASC').all() as Participant[];
}

export function getDrawn(): DrawnEntry[] {
  return getDb().prepare('SELECT * FROM drawn ORDER BY draw_order ASC').all() as DrawnEntry[];
}

export function getCategories(): Category[] {
  return getDb().prepare('SELECT * FROM categories ORDER BY id ASC').all() as Category[];
}

export function getVotes(): Vote[] {
  return getDb().prepare('SELECT * FROM votes').all() as Vote[];
}

export function getHistory(): HistoryEntry[] {
  return getDb().prepare('SELECT * FROM history ORDER BY week DESC').all() as HistoryEntry[];
}

export function getAppState(): AppState {
  return {
    settings: getSettings(),
    participants: getParticipants(),
    drawn: getDrawn(),
    categories: getCategories(),
    votes: getVotes(),
    history: getHistory(),
  };
}

/** Returns names of all participants who won in any past week OR are manually flagged */
export function getPreviousWinnerNames(): Set<string> {
  const db = getDb();
  const historyRows = db.prepare('SELECT results FROM history').all() as { results: string }[];
  const names = new Set<string>();

  for (const row of historyRows) {
    try {
      const results = JSON.parse(row.results) as Record<string, { winner: string }>;
      for (const cat of Object.values(results)) {
        if (cat.winner) names.add(cat.winner);
      }
    } catch {
      // malformed JSON — skip
    }
  }

  const manualWinners = db
    .prepare('SELECT name FROM participants WHERE manual_previous_winner = 1')
    .all() as { name: string }[];
  for (const p of manualWinners) {
    names.add(p.name);
  }

  return names;
}

export function getSuperUsers(): { id: number; email: string }[] {
  return getDb().prepare('SELECT id, email FROM super_users ORDER BY email ASC').all() as { id: number; email: string }[];
}

export function addSuperUser(email: string): { id: number; email: string } {
  const db = getDb();
  const info = db.prepare('INSERT INTO super_users (email) VALUES (?)').run(email.trim().toLowerCase());
  return { id: info.lastInsertRowid as number, email: email.trim().toLowerCase() };
}

export function deleteSuperUser(id: number): void {
  getDb().prepare('DELETE FROM super_users WHERE id = ?').run(id);
}

export function isSuperUser(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  // Check env var list
  const envList = (process.env.ADMIN_SUPER_USERS ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);
  if (envList.includes(normalized)) return true;
  // Check DB table
  const row = getDb().prepare('SELECT 1 FROM super_users WHERE LOWER(email) = ?').get(normalized);
  return row !== undefined;
}
