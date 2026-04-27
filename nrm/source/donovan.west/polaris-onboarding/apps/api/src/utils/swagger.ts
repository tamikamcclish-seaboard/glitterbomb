/**
 * @module swagger
 * OpenAPI/Swagger documentation configuration.
 */
import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Polaris Onboarding API',
      version: '0.1.0',
      description: 'API for submitting Polaris access requests and managing security groups',
    },
    components: {
      schemas: {
        CreateOnboardingRequest: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'phone', 'securityGroupId'],
          properties: {
            firstName: { type: 'string', maxLength: 100 },
            lastName: { type: 'string', maxLength: 100 },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string', maxLength: 20 },
            locations: { type: 'string', maxLength: 2000 },
            contractCompanyName: { type: 'string', maxLength: 200 },
            securityGroupId: { type: 'integer' },
          },
        },
        OnboardingRequest: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            locations: { type: 'string', nullable: true },
            contractCompanyName: { type: 'string', nullable: true },
            securityGroupId: { type: 'integer' },
            securityGroupName: { type: 'string' },
            submittedAt: { type: 'string' },
            submittedBy: { type: 'string' },
          },
        },
        SecurityGroup: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            createdAt: { type: 'string' },
            approvers: {
              type: 'array',
              items: { $ref: '#/components/schemas/Approver' },
            },
          },
        },
        Approver: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            securityGroupId: { type: 'integer' },
            email: { type: 'string' },
            createdAt: { type: 'string' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
            traceId: { type: 'string' },
            details: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['healthy', 'degraded', 'unhealthy'] },
            version: { type: 'string' },
            uptimeSeconds: { type: 'number' },
            timestamp: { type: 'string' },
            checks: {
              type: 'object',
              properties: {
                database: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  },
  apis: ['./src/modules/**/*.routes.ts', './src/app.ts'],
});
