/**
 * GET /api/health — simple health check
 */

import { app, HttpRequest, HttpResponseInit } from '@azure/functions';

app.http('health', {
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (req: HttpRequest): Promise<HttpResponseInit> => {
    return {
      status: 200,
      jsonBody: {
        status: 'healthy',
        version: '0.1.7',
        timestamp: new Date().toISOString(),
        services: {
          openai: !!process.env.AZURE_OPENAI_ENDPOINT,
          fabric: !!process.env.FABRIC_SQL_SERVER,
        },
      },
    };
  },
});
