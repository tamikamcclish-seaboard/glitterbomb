import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import { Server } from 'socket.io';
import { setupDb } from './db/setup';
import { setIo, adminSockets } from './socket/socketState';
import meRouter from './routes/me';
import stateRouter from './routes/state';
import adminRouter from './routes/admin';
import drawRouter from './routes/draw';
import voteRouter from './routes/vote';
import controlsRouter from './routes/controls';
import participantsRouter from './routes/participants';
import categoriesRouter from './routes/categories';
import weekRouter from './routes/week';
import historyRouter from './routes/history';
import exportRouter from './routes/export';
import usersRouter from './routes/users';

setupDb();

const app = express();
const httpServer = http.createServer(app);

// ── Environment ──────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT ?? '3001', 10);
const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173';
const SESSION_SECRET = process.env.SESSION_SECRET ?? 'dev-secret-change-in-production';
const NODE_ENV = process.env.NODE_ENV ?? 'development';

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
  allowedHeaders: ['Content-Type', 'x-ms-client-principal'],
}));

app.use(express.json());

const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: NODE_ENV === 'production' ? 'none' as const : 'strict' as const,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
});

app.use(sessionMiddleware);

// ── Socket.IO ────────────────────────────────────────────────────────────────
// Path is /api/socket.io so that Azure SWA's linked-backend proxy forwards it
// (SWA only proxies paths starting with /api/ to the linked App Service).
const io = new Server(httpServer, {
  path: '/api/socket.io',
  cors: {
    origin: FRONTEND_URL,
    credentials: true,
  },
});
setIo(io);

// Share express-session with Socket.IO
io.use((socket, next) => {
  sessionMiddleware(socket.request as express.Request, {} as express.Response, next as express.NextFunction);
});

io.on('connection', (socket) => {
  const req = socket.request as express.Request & { session: { isAdmin?: boolean } };
  if (req.session?.isAdmin === true) {
    adminSockets.add(socket.id);
  }
  socket.on('disconnect', () => {
    adminSockets.delete(socket.id);
  });
});

// ── Routes ───────────────────────────────────────────────────────────────────
// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', env: NODE_ENV, timestamp: new Date().toISOString() });
});

app.use('/api/me', meRouter);
app.use('/api/state', stateRouter);
app.use('/api/admin', adminRouter);
app.use('/api/draw', drawRouter);
app.use('/api/vote', voteRouter);
app.use('/api/controls', controlsRouter);
app.use('/api/participants', participantsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/week', weekRouter);
app.use('/api/history', historyRouter);
app.use('/api/export', exportRouter);
app.use('/api/admin/users', usersRouter);

// ── Start ────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`[hat-voting-v3] Server running on port ${PORT} (${NODE_ENV})`);
  console.log(`[hat-voting-v3] CORS allowed origin: ${FRONTEND_URL}`);
});

export default app;
