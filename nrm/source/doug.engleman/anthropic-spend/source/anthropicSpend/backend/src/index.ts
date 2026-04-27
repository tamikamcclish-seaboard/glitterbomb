import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import { spendRouter } from './routes/spend.js';
import { groupsRouter } from './routes/groups.js';
import { keysRouter } from './routes/keys.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT ?? '3001', 10);

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());

// Routes
app.use('/api/auth', authRouter);
app.use('/api', healthRouter);
app.use('/api/spend', spendRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/keys', keysRouter);

// Central error handler â€” must be last
app.use(errorHandler);

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[server] Claude Spend backend running on http://localhost:${PORT}`);
  console.log(`[server] Demo mode: ${process.env.DEMO_MODE === 'true'}`);
});

export { app }; // for testing

