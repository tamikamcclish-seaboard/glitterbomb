import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { parseSWAAuth, resolveHelmUser } from './middleware/auth';
import { resolveVisibleSegments } from './middleware/visibility';
import routes from './routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5296;

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use(parseSWAAuth);
app.use(resolveHelmUser);
app.use(resolveVisibleSegments);

// Routes
app.use(routes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`HELM API running on port ${PORT}`);
});

export default app;
