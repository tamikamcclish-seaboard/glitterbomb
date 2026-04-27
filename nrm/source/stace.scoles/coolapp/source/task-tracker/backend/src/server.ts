import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { runMigrations } from './db/migrate';

const PORT = parseInt(process.env.PORT || '3001', 10);

async function start(): Promise<void> {
  try {
    // Run database migrations
    await runMigrations();
    console.log('Database migrations complete.');

    // Start server
    app.listen(PORT, () => {
      console.log(`Task Tracker API listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
