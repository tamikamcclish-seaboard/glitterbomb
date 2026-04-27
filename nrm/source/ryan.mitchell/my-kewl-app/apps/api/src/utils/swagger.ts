/**
 * @module swagger
 * @description Swagger/OpenAPI configuration for the My Kewl App API.
 * Auto-generates API documentation from JSDoc annotations on route handlers.
 *
 * Access the interactive docs at `GET /api/docs` when the server is running.
 */
import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'My Kewl App — Todo API',
      version: '1.0.0',
      description:
        'REST API for managing tasks, projects, and tags. ' +
        'Single-user personal productivity app backed by Prisma + Fabric SQL (production) or SQLite (local dev).',
      contact: {
        name: 'My Kewl App Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:3001',
        description: 'Local development',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Entra ID (Azure AD) JWT token. In local dev with DEV_AUTH_BYPASS=true, this is not required.',
        },
      },
      schemas: {
        Task: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string', maxLength: 500 },
            notes: { type: 'string', nullable: true, maxLength: 5000 },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            priority: { type: 'string', enum: ['HIGH', 'MEDIUM', 'LOW'], nullable: true },
            status: { type: 'string', enum: ['TODO', 'DONE'] },
            projectId: { type: 'string', format: 'uuid', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            tags: {
              type: 'array',
              items: { $ref: '#/components/schemas/Tag' },
            },
            project: {
              nullable: true,
              $ref: '#/components/schemas/Project',
            },
          },
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', maxLength: 200 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            taskCount: { type: 'integer' },
          },
        },
        Tag: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', maxLength: 100 },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        PaginatedTasks: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/Task' },
            },
            total: { type: 'integer' },
            offset: { type: 'integer' },
            limit: { type: 'integer' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: {
                  type: 'array',
                  nullable: true,
                  items: {
                    type: 'object',
                    properties: {
                      field: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
                correlationId: { type: 'string', format: 'uuid' },
              },
            },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['healthy', 'unhealthy'] },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/app.ts', './src/modules/**/*.routes.ts'],
};

/** Compiled OpenAPI specification generated from JSDoc annotations. */
const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
