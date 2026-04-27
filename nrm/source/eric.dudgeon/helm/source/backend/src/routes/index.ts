import { Router } from 'express';
import authRoutes from './auth';
import organizationRoutes from './organization';
import bulkUploadRoutes from './bulkUpload';
import investmentRoutes from './investments';
import commentRoutes from './comments';
import attachmentRoutes from './attachments';
import costLineRoutes from './costLines';
import approvalRoutes from './approvals';
import checklistRoutes from './checklist';
import budgetRoutes from './budgets';
import forecastRoutes from './forecasts';
import analyticsRoutes from './analytics';
import reportRoutes from './reports';
import scenarioRoutes from './scenarios';
import settingsRoutes from './settings';
import customFieldRoutes from './customFields';
import userViewRoutes from './userViews';

const router = Router();

// Mount route modules
router.use(authRoutes);
router.use(organizationRoutes);
// Bulk upload BEFORE investment routes so /api/investments/upload/* is matched before /:id
router.use(bulkUploadRoutes);
// Approval routes BEFORE investment routes so /api/investments/:id/submit etc. are matched before /:id
router.use(approvalRoutes);
router.use(checklistRoutes);
router.use(investmentRoutes);
router.use(budgetRoutes);
router.use(forecastRoutes);
router.use(commentRoutes);
router.use(attachmentRoutes);
router.use(costLineRoutes);
router.use(analyticsRoutes);
router.use(reportRoutes);
router.use(scenarioRoutes);
router.use(settingsRoutes);
router.use(customFieldRoutes);
router.use(userViewRoutes);

// Health check
router.get('/api/ping', (_req, res) => {
  res.json({ message: 'pong' });
});

export default router;
