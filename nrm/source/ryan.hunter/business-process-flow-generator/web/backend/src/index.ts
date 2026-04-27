import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config({ path: path.resolve(fileURLToPath(import.meta.url), '../../../.env.local') });

import { initializeDatabase } from './services/database.js';
import { setupUploadRoute } from './routes/upload.js';
import { setupPasteRoute } from './routes/paste.js';
import { setupChatRoute } from './routes/chat.js';
import { setupDiagramsRoute } from './routes/diagrams.js';
import { setupExportRoute } from './routes/export.js';

const app = express();
const PORT = parseInt(process.env.BACKEND_PORT || '5000', 10);

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Initialize database
try {
  initializeDatabase();
} catch (error) {
  console.error('Failed to initialize database:', error);
  process.exit(1);
}

// API Routes
const apiRouter = express.Router();

setupUploadRoute(apiRouter);
setupPasteRoute(apiRouter);
setupChatRoute(apiRouter);
setupDiagramsRoute(apiRouter);
setupExportRoute(apiRouter);

app.use('/api', apiRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Business Process Flow Generator — Backend',
    version: '0.1.0',
    endpoints: {
      'POST /api/upload': 'Upload document and generate diagram',
      'POST /api/paste': 'Paste text and generate diagram',
      'POST /api/chat': 'Chat description and generate diagram',
      'GET /api/diagrams': 'List recent diagrams',
      'POST /api/export': 'Export diagram to VDX format',
      'GET /health': 'Health check',
    },
  });
});

// Error handling
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║ ✓ Backend Server Running                                   ║
║                                                            ║
║ 📍 http://localhost:${PORT}                                 ║
║ 🔗 API: http://localhost:${PORT}/api                       ║
║ 💊 Health: http://localhost:${PORT}/health                 ║
║                                                            ║
║ Frontend should be running on http://localhost:3000       ║
╚════════════════════════════════════════════════════════════╝
  `);
});
