import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  ldap: {
    url: process.env.LDAP_URL || '',
    baseDN: process.env.LDAP_BASE_DN || '',
    bindDN: process.env.LDAP_BIND_DN || '',
    bindPassword: process.env.LDAP_BIND_PASSWORD || '',
  },
  azureOpenAI: {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT || '',
    apiKey: process.env.AZURE_OPENAI_API_KEY || '',
    deployment: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o',
  },
};

export function validateConfig(): void {
  const { ldap } = config;
  const missing: string[] = [];
  if (!ldap.url) missing.push('LDAP_URL');
  if (!ldap.baseDN) missing.push('LDAP_BASE_DN');
  if (!ldap.bindDN) missing.push('LDAP_BIND_DN');
  if (!ldap.bindPassword) missing.push('LDAP_BIND_PASSWORD');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill in values.`);
  }
}
