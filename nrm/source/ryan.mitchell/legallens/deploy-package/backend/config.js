/**
 * Shared configuration — reads from .env file via dotenv
 *
 * For local/LAN testing: only ANTHROPIC_API_KEY is required.
 * For production: use Azure-specific env vars (see ARCHITECTURE.md).
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
// Load .env from backend root before reading any env vars
const __cfgDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__cfgDir, '..', '.env') });
export const config = {
    // Anthropic (direct API key for local testing)
    anthropic: {
        apiKey: process.env.ANTHROPIC_API_KEY || '',
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    },
    // Server
    port: parseInt(process.env.PORT || '3000', 10),
    staticDir: process.env.STATIC_DIR || '../dist',
    // Data storage (JSON files on disk)
    dataDir: process.env.DATA_DIR || './data',
    // ── Production settings (not used in local mode) ──
    // Azure OpenAI (Managed Identity)
    azureOpenai: {
        endpoint: process.env.AZURE_OPENAI_ENDPOINT || '',
        deployment: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o',
        apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-12-01-preview',
    },
    // Microsoft Fabric SQL Endpoint
    fabric: {
        server: process.env.FABRIC_SQL_SERVER || '',
        database: process.env.FABRIC_SQL_DATABASE || 'LegalLens',
    },
};
//# sourceMappingURL=config.js.map