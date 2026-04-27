import express from 'express';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { initDb } from './db';
import exerciseRoutes from './routes/exercises';
import userRoutes from './routes/users';
import emailRoutes from './routes/email';

initDb();

const app = express();
const PORT = process.env['PORT'] ?? 3001;

app.use(express.json());
app.use('/api/exercises', exerciseRoutes);
app.use('/api/users', userRoutes);
app.use('/api', emailRoutes);

// Regenerate VPG data from the Excel workbook
app.post('/api/refresh-data', (_req, res) => {
  const scriptPath = path.resolve(import.meta.dirname, '..', 'scripts', 'generate-vpg-data.mjs');
  execFile('node', [scriptPath], { timeout: 30_000 }, (error, stdout, stderr) => {
    if (error) {
      console.error('refresh-data failed:', stderr || error.message);
      res.status(500).json({ error: 'Data refresh failed', details: stderr || error.message });
      return;
    }
    console.log('refresh-data:', stdout);
    res.json({ ok: true });
  });
});

// Serve the latest VPG layout JSON from disk
app.get('/api/vpg-layout', async (_req, res) => {
  const jsonPath = path.resolve(import.meta.dirname, '..', 'src', 'data', 'vpgLayout.json');
  try {
    const raw = await readFile(jsonPath, 'utf-8');
    res.type('json').send(raw);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read VPG layout', details: err.message });
  }
});

if (process.env['NODE_ENV'] === 'production') {
  const distPath = path.resolve(import.meta.dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
