import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware';
import { io, adminSockets } from '../socket/socketState';
import { isSuperUser, getSuperUsers, addSuperUser, deleteSuperUser } from '../db/queries';
import { computeTally } from './vote';

const router = Router();

// POST /api/admin/login — identity-based, no password
router.post('/login', requireAuth, (req, res) => {
  const email = req.user!.displayName;

  if (!isSuperUser(email)) {
    res.status(403).json({ error: 'forbidden', message: 'You are not authorized to access the admin panel.' });
    return;
  }

  const socketId = req.headers['x-socket-id'];
  if (socketId && typeof socketId === 'string' && io.sockets.sockets.has(socketId)) {
    adminSockets.add(socketId);
  }

  res.json({ ok: true });
});

// POST /api/admin/logout
router.post('/logout', requireAdmin, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ error: 'server_error', message: 'Failed to destroy session.' });
      return;
    }
    res.json({ ok: true });
  });
});

// GET /api/admin/super-users — returns merged list (env-var built-ins + DB)
router.get('/super-users', requireAuth, requireAdmin, (req, res) => {
  const envList = (process.env.ADMIN_SUPER_USERS ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

  const builtIn = envList.map(email => ({ id: null, email, is_builtin: true }));
  const dbUsers = getSuperUsers().map(u => ({ ...u, is_builtin: false }));

  // Merge — if a DB user is also in the env list, show them as builtin only
  const dbFiltered = dbUsers.filter(u => !envList.includes(u.email));

  res.json([...builtIn, ...dbFiltered]);
});

// POST /api/admin/super-users
router.post('/super-users', requireAuth, requireAdmin, (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email || typeof email !== 'string' || email.trim().length < 3) {
    res.status(400).json({ error: 'bad_request', message: 'A valid email is required.' });
    return;
  }

  const normalized = email.trim().toLowerCase();

  // Check if already in env list
  const envList = (process.env.ADMIN_SUPER_USERS ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);
  if (envList.includes(normalized)) {
    res.status(409).json({ error: 'already_exists', message: 'This user is already a built-in super user.' });
    return;
  }

  try {
    const created = addSuperUser(normalized);
    res.status(201).json({ ...created, is_builtin: false });
  } catch (err: unknown) {
    const e = err as { code?: string };
    if (e?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'already_exists', message: 'This email is already a super user.' });
      return;
    }
    throw err;
  }
});

// DELETE /api/admin/super-users/:id
router.delete('/super-users/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'bad_request', message: 'Invalid id.' });
    return;
  }
  deleteSuperUser(id);
  res.json({ ok: true });
});

// GET /api/admin/tally — returns current vote tally (admin only)
router.get('/tally', requireAuth, requireAdmin, (_req, res) => {
  const { tally, participation } = computeTally();
  res.json({ tally, participation });
});

export default router;
