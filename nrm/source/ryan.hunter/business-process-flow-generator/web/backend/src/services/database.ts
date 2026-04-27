import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/bpfg.db');

let db: Database.Database | null = null;

export function initializeDatabase(): void {
  try {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');

    // Create tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS diagrams (
        id TEXT PRIMARY KEY,
        inputType TEXT NOT NULL,
        inputPreview TEXT NOT NULL,
        diagramSvg TEXT NOT NULL,
        diagramVdx BLOB,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS files (
        id TEXT PRIMARY KEY,
        diagramId TEXT NOT NULL,
        filename TEXT NOT NULL,
        path TEXT NOT NULL,
        uploadedAt TEXT NOT NULL,
        FOREIGN KEY (diagramId) REFERENCES diagrams(id)
      );

      CREATE INDEX IF NOT EXISTS idx_diagrams_createdAt ON diagrams(createdAt DESC);
      CREATE INDEX IF NOT EXISTS idx_files_diagramId ON files(diagramId);
    `);

    console.log('✓ Database initialized at', dbPath);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

export interface DiagramRecord {
  id: string;
  inputType: 'upload' | 'paste' | 'chat';
  inputPreview: string;
  diagramSvg: string;
  diagramVdx: Buffer | null;
  createdAt: string;
  updatedAt: string;
}

export function createDiagram(record: Omit<DiagramRecord, 'createdAt' | 'updatedAt'>): DiagramRecord {
  const db = getDatabase();
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO diagrams (id, inputType, inputPreview, diagramSvg, diagramVdx, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(record.id, record.inputType, record.inputPreview, record.diagramSvg, record.diagramVdx, now, now);

  return {
    ...record,
    createdAt: now,
    updatedAt: now,
  };
}

export function getDiagram(id: string): DiagramRecord | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM diagrams WHERE id = ?');
  return stmt.get(id) as DiagramRecord | undefined;
}

export function listDiagrams(limit = 10): DiagramRecord[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM diagrams ORDER BY createdAt DESC LIMIT ?');
  return stmt.all(limit) as DiagramRecord[];
}

export function createFileRecord(diagramId: string, filename: string, filepath: string): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO files (id, diagramId, filename, path, uploadedAt)
    VALUES (?, ?, ?, ?, ?)
  `);

  stmt.run(uuid(), diagramId, filename, filepath, new Date().toISOString());
}
