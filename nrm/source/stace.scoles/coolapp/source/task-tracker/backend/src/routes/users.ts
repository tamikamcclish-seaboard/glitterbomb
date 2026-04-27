import { Router } from 'express';

const router = Router();

// Hardcoded team members — in production, this would come from Entra ID
const TEAM_MEMBERS = [
  { name: 'Alice Johnson', email: 'alice.johnson@seaboardfoods.com' },
  { name: 'Bob Martinez', email: 'bob.martinez@seaboardfoods.com' },
  { name: 'Carol Chen', email: 'carol.chen@seaboardfoods.com' },
];

router.get('/api/users', (_req, res) => {
  res.json(TEAM_MEMBERS);
});

export default router;
