/**
 * GET/POST /api/library — list or create clauses
 * GET/PUT/DELETE /api/library/:id — single clause CRUD
 */
import { getClauses, searchClauses, getClauseById, createClause, updateClause, deleteClause, } from '../services/clauseStore.js';
export async function libraryRoute(req, res) {
    try {
        if (req.method === 'GET') {
            const category = req.query.category;
            const search = req.query.search;
            let entries;
            if (search) {
                entries = searchClauses(search);
                if (category) {
                    entries = entries.filter((e) => e.category === category);
                }
            }
            else {
                entries = getClauses(category || undefined);
            }
            console.log(`  Returning ${entries.length} library entries`);
            res.json(entries);
            return;
        }
        if (req.method === 'POST') {
            const body = req.body;
            if (!body.title?.trim() || !body.text?.trim()) {
                res.status(400).json({ error: 'Title and text are required' });
                return;
            }
            const clause = createClause(body);
            console.log(`  Created clause: ${clause.id}`);
            res.status(201).json(clause);
            return;
        }
        res.status(405).json({ error: 'Method not allowed' });
    }
    catch (error) {
        console.error('  Library endpoint error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
export async function libraryItemRoute(req, res) {
    try {
        const { id } = req.params;
        if (!id) {
            res.status(400).json({ error: 'Missing clause ID' });
            return;
        }
        if (req.method === 'GET') {
            const clause = getClauseById(id);
            if (!clause) {
                res.status(404).json({ error: 'Clause not found' });
                return;
            }
            res.json(clause);
            return;
        }
        if (req.method === 'PUT') {
            const body = req.body;
            const updated = updateClause(id, body);
            if (!updated) {
                res.status(404).json({ error: 'Clause not found' });
                return;
            }
            console.log(`  Updated clause: ${id}`);
            res.json(updated);
            return;
        }
        if (req.method === 'DELETE') {
            const deleted = deleteClause(id);
            if (!deleted) {
                res.status(404).json({ error: 'Clause not found' });
                return;
            }
            console.log(`  Deleted clause: ${id}`);
            res.json({ success: true });
            return;
        }
        res.status(405).json({ error: 'Method not allowed' });
    }
    catch (error) {
        console.error('  Library item error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
//# sourceMappingURL=library.js.map