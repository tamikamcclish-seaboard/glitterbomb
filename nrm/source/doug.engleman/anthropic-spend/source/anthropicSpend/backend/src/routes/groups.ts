import { Router, Request, Response, NextFunction } from 'express';
import { GroupService } from '../services/GroupService.js';
import { authGuard } from '../middleware/authGuard.js';

export const groupsRouter = Router();

groupsRouter.get('/', (_req: Request, res: Response) => {
  res.json(GroupService.listGroups());
});

groupsRouter.post('/', authGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body as { name?: string };
    if (!name) return void res.status(400).json({ error: 'name is required', code: 'MISSING_NAME' });
    const group = GroupService.createGroup(name);
    res.status(201).json(group);
  } catch (err) { next(err); }
});

groupsRouter.patch('/:id', authGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body as { name?: string };
    if (!name) return void res.status(400).json({ error: 'name is required', code: 'MISSING_NAME' });
    const group = GroupService.renameGroup(String(req.params.id), name);
    res.json(group);
  } catch (err) { next(err); }
});

groupsRouter.delete('/:id', authGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    GroupService.deleteGroup(String(req.params.id));
    res.status(204).send();
  } catch (err) { next(err); }
});

