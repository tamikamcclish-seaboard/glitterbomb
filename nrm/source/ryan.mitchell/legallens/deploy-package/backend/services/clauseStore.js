/**
 * JSON file-based clause library storage
 *
 * Stores clauses in a simple JSON file on disk.
 * Replaces Fabric SQL for local/LAN testing.
 *
 * Production: swap this for services/fabric.ts (see ARCHITECTURE.md)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { ClauseCategory } from '../models/types.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const CLAUSES_FILE = path.join(DATA_DIR, 'clauses.json');
const HISTORY_FILE = path.join(DATA_DIR, 'analysis-history.json');
// ── Ensure data directory and seed file exist ───────────────
function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}
function loadClauses() {
    ensureDataDir();
    if (!fs.existsSync(CLAUSES_FILE)) {
        // Seed with default clauses
        const seed = getDefaultClauses();
        saveClauses(seed);
        return seed;
    }
    const raw = fs.readFileSync(CLAUSES_FILE, 'utf-8');
    return JSON.parse(raw);
}
function saveClauses(clauses) {
    ensureDataDir();
    fs.writeFileSync(CLAUSES_FILE, JSON.stringify(clauses, null, 2), 'utf-8');
}
// ── CRUD Operations ─────────────────────────────────────────
export function getClauses(category) {
    const clauses = loadClauses();
    if (category) {
        return clauses.filter((c) => c.category === category);
    }
    return clauses;
}
export function searchClauses(query) {
    const q = query.toLowerCase();
    return loadClauses().filter((c) => c.title.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)));
}
export function getClauseById(id) {
    return loadClauses().find((c) => c.id === id);
}
export function createClause(input, createdBy = 'local-user') {
    const clauses = loadClauses();
    const clause = {
        id: `USR-${uuidv4().slice(0, 8).toUpperCase()}`,
        ...input,
        usageCount: 0,
        lastUpdated: new Date(),
        createdBy,
    };
    clauses.unshift(clause);
    saveClauses(clauses);
    return clause;
}
export function updateClause(id, updates) {
    const clauses = loadClauses();
    const idx = clauses.findIndex((c) => c.id === id);
    if (idx === -1)
        return undefined;
    clauses[idx] = {
        ...clauses[idx],
        ...updates,
        lastUpdated: new Date(),
    };
    saveClauses(clauses);
    return clauses[idx];
}
export function deleteClause(id) {
    const clauses = loadClauses();
    const idx = clauses.findIndex((c) => c.id === id);
    if (idx === -1)
        return false;
    clauses.splice(idx, 1);
    saveClauses(clauses);
    return true;
}
// ── Analysis History (append-only log) ──────────────────────
export function saveAnalysisHistory(entry) {
    ensureDataDir();
    let history = [];
    if (fs.existsSync(HISTORY_FILE)) {
        history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    }
    history.push(entry);
    // Keep last 100 entries
    if (history.length > 100) {
        history = history.slice(-100);
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');
}
// ── Seed Data ───────────────────────────────────────────────
function getDefaultClauses() {
    return [
        {
            id: 'LIA-001-v2',
            category: ClauseCategory.Liability,
            subcategory: 'cap-mutual',
            positionTier: 'preferred',
            title: 'Mutual Liability Cap (12-month fees)',
            text: "Each party's total liability under this Agreement shall not exceed the greater of $500,000 or the total fees paid or payable during the twelve (12) month period preceding the claim.",
            summary: 'Mutual liability cap at 12-month fees or $500K floor.',
            tags: ['liability', 'cap', 'mutual', 'fees'],
            usageCount: 34,
            lastUpdated: new Date('2025-11-15'),
            createdBy: 'legal.admin@seaboard.com',
        },
        {
            id: 'LIA-002-v1',
            category: ClauseCategory.Liability,
            subcategory: 'cap-extended',
            positionTier: 'acceptable',
            title: 'Extended Liability Cap (24-month fees)',
            text: "Each party's total liability shall not exceed the total fees paid during the twenty-four (24) month period preceding the claim, provided that this limitation shall not apply to claims arising from gross negligence or willful misconduct.",
            summary: '24-month fee cap with gross negligence carve-out.',
            tags: ['liability', 'cap', 'gross negligence', 'extended'],
            usageCount: 12,
            lastUpdated: new Date('2025-10-20'),
            createdBy: 'legal.admin@seaboard.com',
        },
        {
            id: 'INDEM-001-v3',
            category: ClauseCategory.Indemnification,
            subcategory: 'mutual-indemnification',
            positionTier: 'preferred',
            title: 'Mutual Indemnification (Breach + IP)',
            text: "Each party shall defend, indemnify, and hold harmless the other party from and against any third-party claims, damages, losses, and expenses arising out of the Indemnifying Party's breach, gross negligence, or IP infringement.",
            summary: 'Mutual indemnification for breaches, gross negligence, and IP.',
            tags: ['indemnification', 'mutual', 'IP', 'breach'],
            usageCount: 28,
            lastUpdated: new Date('2025-12-01'),
            createdBy: 'legal.admin@seaboard.com',
        },
        {
            id: 'IP-001-v2',
            category: ClauseCategory.IntellectualProperty,
            subcategory: 'work-product-ownership',
            positionTier: 'preferred',
            title: 'Company Owns Custom Work Product',
            text: 'All deliverables created specifically for Company shall be owned by Company upon payment. Provider retains ownership of pre-existing IP and grants Company a perpetual, royalty-free, non-exclusive license.',
            summary: 'Company owns custom work product. Provider keeps pre-existing IP with license-back.',
            tags: ['IP', 'ownership', 'work product', 'license'],
            usageCount: 45,
            lastUpdated: new Date('2025-09-10'),
            createdBy: 'gc@seaboard.com',
        },
        {
            id: 'TERM-002-v1',
            category: ClauseCategory.TermTermination,
            subcategory: 'convenience-termination',
            positionTier: 'preferred',
            title: '60-Day Convenience Termination',
            text: 'Either party may terminate upon sixty (60) days prior written notice. Material breach termination requires thirty (30) day cure period.',
            summary: '60-day convenience termination with 30-day cure period for breach.',
            tags: ['termination', 'convenience', 'cure period', 'notice'],
            usageCount: 31,
            lastUpdated: new Date('2025-08-22'),
            createdBy: 'legal.admin@seaboard.com',
        },
        {
            id: 'CONF-001-v1',
            category: ClauseCategory.Confidentiality,
            subcategory: 'indefinite-trade-secrets',
            positionTier: 'preferred',
            title: 'Confidentiality with Trade Secret Protection',
            text: 'Each party agrees to hold in confidence all Confidential Information for a period of three (3) years following disclosure; provided that obligations regarding trade secrets shall continue indefinitely.',
            summary: '3-year confidentiality with indefinite trade secret protection.',
            tags: ['confidentiality', 'trade secrets', 'NDA'],
            usageCount: 22,
            lastUpdated: new Date('2025-11-30'),
            createdBy: 'legal.admin@seaboard.com',
        },
        {
            id: 'DPR-001-v1',
            category: ClauseCategory.DataPrivacy,
            subcategory: 'data-protection',
            positionTier: 'preferred',
            title: 'Data Protection & GDPR Compliance',
            text: 'Provider shall comply with all applicable data protection laws, including GDPR and CCPA. Provider shall implement appropriate technical and organizational measures, provide breach notification within 72 hours, and process personal data only as instructed by Company.',
            summary: 'Comprehensive data protection with GDPR/CCPA compliance and breach notification.',
            tags: ['data privacy', 'GDPR', 'CCPA', 'breach notification'],
            usageCount: 18,
            lastUpdated: new Date('2026-01-05'),
            createdBy: 'privacy@seaboard.com',
        },
        {
            id: 'GOV-001-v1',
            category: ClauseCategory.DisputeResolution,
            subcategory: 'governing-law',
            positionTier: 'preferred',
            title: 'Kansas Governing Law & Venue',
            text: 'This Agreement shall be governed by the laws of the State of Kansas, without regard to conflict of laws principles. Any dispute arising under this Agreement shall be resolved in the state or federal courts located in Shawnee County, Kansas.',
            summary: 'Kansas governing law with Shawnee County venue.',
            tags: ['governing law', 'Kansas', 'venue', 'dispute'],
            usageCount: 52,
            lastUpdated: new Date('2025-07-18'),
            createdBy: 'gc@seaboard.com',
        },
    ];
}
//# sourceMappingURL=clauseStore.js.map