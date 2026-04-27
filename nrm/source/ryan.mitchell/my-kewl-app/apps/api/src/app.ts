/**
 * @module app
 * @description Express application entry point for the My Kewl App Todo API.
 * Bootstraps middleware, authentication, dependency injection, route registration,
 * and Swagger UI documentation.
 *
 * @see {@link module:swagger} for OpenAPI configuration
 */
import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import logger from './utils/logger.js';
import config from './utils/config.js';
import prisma from './utils/prisma.js';
import swaggerSpec from './utils/swagger.js';

import { correlationMiddleware } from './middleware/correlation.middleware.js';
import { authMiddleware } from './middleware/auth.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';

import { TaskRepository } from './modules/tasks/tasks.repository.js';
import { TaskService } from './modules/tasks/tasks.service.js';
import { createTaskRoutes } from './modules/tasks/tasks.routes.js';

import { ProjectRepository } from './modules/projects/projects.repository.js';
import { ProjectService } from './modules/projects/projects.service.js';
import { createProjectRoutes } from './modules/projects/projects.routes.js';

import { TagRepository } from './modules/tags/tags.repository.js';
import { TagService } from './modules/tags/tags.service.js';
import { createTagRoutes, createTaskTagRoutes } from './modules/tags/tags.routes.js';

// ── Bootstrap ──────────────────────────────────────────────────────
const app = express();

// Global middleware
app.use(cors({ origin: config.CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(correlationMiddleware);
app.use(pinoHttp({ logger }));

// ── API Documentation (unauthenticated) ───────────────────────────
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'My Kewl App — API Docs' }));
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

/**
 * @openapi
 * /api/health:
 *   get:
 *     summary: Health check
 *     description: Returns API health status by pinging the database. No authentication required.
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *       503:
 *         description: API is unhealthy (database unreachable)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'unhealthy', timestamp: new Date().toISOString() });
  }
});

// Auth wall – everything below requires a valid Entra ID token
app.use('/api/v1', authMiddleware);

// ── Wire up DI ─────────────────────────────────────────────────────
const taskRepo = new TaskRepository(prisma);
const taskService = new TaskService(taskRepo);

const projectRepo = new ProjectRepository(prisma);
const projectService = new ProjectService(projectRepo);

const tagRepo = new TagRepository(prisma);
const tagService = new TagService(tagRepo);

// ── Register routes ────────────────────────────────────────────────
app.use('/api/v1/tasks', createTaskRoutes(taskService));
app.use('/api/v1/tasks/:id/tags', createTaskTagRoutes(tagService));
app.use('/api/v1/projects', createProjectRoutes(projectService));
app.use('/api/v1/tags', createTagRoutes(tagService));

// Error handler (must be last)
app.use(errorMiddleware);

// ── Start server ───────────────────────────────────────────────────
const PORT = config.PORT;

app.listen(PORT, () => {
  logger.info({ port: PORT }, `todo-api listening on port ${PORT}`);
});

export default app;
