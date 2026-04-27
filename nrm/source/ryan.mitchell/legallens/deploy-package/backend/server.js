/**
 * LegalLens Express Server
 *
 * Lightweight backend for local/LAN testing.
 * Replaces Azure Functions + Fabric SQL with:
 *   - Express.js (HTTP server)
 *   - JSON files on disk (clause library)
 *   - OpenAI SDK directly (API key auth)
 *   - HTTPS via office-addin-dev-certs
 *
 * Production target: Azure Functions + Fabric SQL + Managed Identity
 * (see backend/ARCHITECTURE.md for the long-term plan)
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { analyzeRoute } from './routes/analyze.js';
import { compareRoute } from './routes/compare.js';
import { libraryRoute, libraryItemRoute } from './routes/library.js';
import { healthRoute } from './routes/health.js';
const PORT = parseInt(process.env.PORT || '3000', 10);
const STATIC_DIR = path.resolve(__dirname, process.env.STATIC_DIR || '../../dist');
const app = express();
// ── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '5mb' })); // contracts can be large
// Request logging
app.use((req, _res, next) => {
    if (req.path.startsWith('/api/')) {
        console.log(`  ${req.method} ${req.path}`);
    }
    next();
});
// ── API Routes ──────────────────────────────────────────────
app.post('/api/analyze', analyzeRoute);
app.post('/api/compare', compareRoute);
app.get('/api/library', libraryRoute);
app.post('/api/library', libraryRoute);
app.get('/api/library/:id', libraryItemRoute);
app.put('/api/library/:id', libraryItemRoute);
app.delete('/api/library/:id', libraryItemRoute);
app.get('/api/health', healthRoute);
// ── Static Files (built frontend) ──────────────────────────
if (fs.existsSync(STATIC_DIR)) {
    app.use(express.static(STATIC_DIR));
    // Fallback: serve taskpane.html for any unmatched route
    app.get('*', (_req, res) => {
        const taskpane = path.join(STATIC_DIR, 'taskpane.html');
        if (fs.existsSync(taskpane)) {
            res.sendFile(taskpane);
        }
        else {
            res.status(404).send('Not found — run `npm run build` in the project root first.');
        }
    });
}
else {
    console.warn(`  ⚠  Static dir not found: ${STATIC_DIR}`);
    console.warn('     Run `npm run build` in the project root to generate it.');
}
// ── HTTPS Setup (Office Add-ins require HTTPS) ─────────────
const certDir = path.join(os.homedir(), '.office-addin-dev-certs');
const certFile = path.join(certDir, 'localhost.crt');
const keyFile = path.join(certDir, 'localhost.key');
function getLocalIPs() {
    const interfaces = os.networkInterfaces();
    const ips = [];
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name] || []) {
            if (iface.family === 'IPv4' && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }
    return ips;
}
if (fs.existsSync(certFile) && fs.existsSync(keyFile)) {
    // HTTPS mode (required for Office Add-ins)
    const server = https.createServer({
        cert: fs.readFileSync(certFile),
        key: fs.readFileSync(keyFile),
    }, app);
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`\n  ERROR: Port ${PORT} is already in use.\n`);
        }
        else {
            console.error('\n  Server error:', err.message);
        }
        process.exit(1);
    });
    server.listen(PORT, '0.0.0.0', () => {
        const ips = getLocalIPs();
        console.log('');
        console.log('  ╔════════════════════════════════════════════════════════╗');
        console.log('  ║   LegalLens Backend (Express + OpenAI)                ║');
        console.log('  ╠════════════════════════════════════════════════════════╣');
        console.log(`  ║   Local:   https://localhost:${PORT}                    ║`);
        ips.forEach((ip) => {
            const padded = `https://${ip}:${PORT}`.padEnd(40);
            console.log(`  ║   LAN:     ${padded} ║`);
        });
        console.log('  ║                                                        ║');
        console.log(`  ║   API:     https://localhost:${PORT}/api/health          ║`);
        console.log('  ║   Mode:    HTTPS (Office Add-in compatible)            ║');
        console.log('  ║                                                        ║');
        console.log('  ║   Press Ctrl+C to stop                                 ║');
        console.log('  ╚════════════════════════════════════════════════════════╝');
        console.log('');
    });
}
else {
    // Fallback: HTTP mode (won't work with Office Add-ins but fine for API testing)
    console.warn('');
    console.warn('  ⚠  SSL certs not found — starting in HTTP mode.');
    console.warn('     Office Add-ins require HTTPS. To fix, run:');
    console.warn('     npx office-addin-dev-certs install --days 365');
    console.warn(`     Expected location: ${certDir}`);
    console.warn('');
    const server = http.createServer(app);
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`  HTTP server running at http://localhost:${PORT}`);
        console.log(`  API health check: http://localhost:${PORT}/api/health`);
        console.log('');
    });
}
//# sourceMappingURL=server.js.map