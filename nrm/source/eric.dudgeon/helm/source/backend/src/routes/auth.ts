import { Router } from 'express';
import { requireAuth } from '../middleware/auth';

const router = Router();

/**
 * GET /api/auth/me — Return the current authenticated user's profile.
 */
router.get('/api/auth/me', requireAuth, (req, res) => {
  const user = req.helmUser!;
  res.json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    segmentId: user.segmentId,
    isAdmin: user.role === 'ADMIN' || user.systemAdmin,
  });
});

export default router;
