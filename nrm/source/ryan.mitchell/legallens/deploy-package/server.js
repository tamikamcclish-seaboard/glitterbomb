/**
 * LegalLens v1.0 — Deployment Server
 * 
 * Thin wrapper that sets the correct static directory for the
 * deploy package layout, then starts the real server.
 */

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Point static files to this directory (taskpane.html, assets/, etc. are here)
// The backend server.js resolves STATIC_DIR relative to its own __dirname (backend/),
// so we pass an absolute path to the deploy-package root.
process.env.STATIC_DIR = __dirname;

// Import and run the actual server
import './backend/server.js';
