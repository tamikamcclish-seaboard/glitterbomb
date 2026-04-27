/**
 * @module utils/config
 * @description Typed, Zod-validated application configuration.
 * Reads environment variables and fails fast at startup if required
 * values are missing or invalid.
 */
import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  AZURE_AD_TENANT_ID: z.string().min(1, 'AZURE_AD_TENANT_ID is required'),
  AZURE_AD_CLIENT_ID: z.string().min(1, 'AZURE_AD_CLIENT_ID is required'),
  ALLOWED_USER_OID: z.string().min(1, 'ALLOWED_USER_OID is required'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.string().default('info'),
  DEV_AUTH_BYPASS: z.coerce.boolean().default(false),
});

export type Config = z.infer<typeof configSchema>;

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    const result = configSchema.safeParse(process.env);
    if (!result.success) {
      console.error('Invalid configuration:', result.error.format());
      process.exit(1);
    }
    _config = result.data;
  }
  return _config;
}

const config = getConfig();
export default config;
