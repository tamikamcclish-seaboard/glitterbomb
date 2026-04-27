import fs from 'fs';
import path from 'path';
import pool from './connection';

export async function runMigrations(): Promise<void> {
  // Create migrations tracking table if it doesn't exist
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Get already-applied migrations
  const [rows] = await pool.execute('SELECT name FROM _migrations ORDER BY id');
  const applied = new Set((rows as Array<{ name: string }>).map(r => r.name));

  // Read migration files
  const migrationsDir = path.join(__dirname, '../../migrations');
  if (!fs.existsSync(migrationsDir)) {
    console.log('No migrations directory found — skipping.');
    return;
  }

  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }
    console.log(`Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await pool.execute(sql);
    await pool.execute('INSERT INTO _migrations (name) VALUES (?)', [file]);
    console.log(`Applied: ${file}`);
  }
}
