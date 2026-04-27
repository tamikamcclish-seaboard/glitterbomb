import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware';

const router = Router();

// Cache the access token to avoid fetching a new one on every request
let cachedToken: { value: string; expiresAt: number } | null = null;

async function getGraphToken(): Promise<string | null> {
  const tenantId = process.env.GRAPH_TENANT_ID;
  const clientId = process.env.GRAPH_CLIENT_ID;
  const clientSecret = process.env.GRAPH_CLIENT_SECRET;

  if (!tenantId || !clientId || !clientSecret) return null;

  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope: 'https://graph.microsoft.com/.default',
  });

  const res = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  if (!res.ok) return null;

  const data = await res.json() as { access_token: string; expires_in: number };
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return cachedToken.value;
}

export interface GraphUser {
  id: string;
  displayName: string;
  mail: string | null;
  userPrincipalName: string;
}

// GET /api/admin/users/search?q=...
// Requires Graph env vars. Returns [] gracefully if not configured or on error.
router.get('/search', requireAuth, requireAdmin, async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (q.length < 2) {
    res.json([]);
    return;
  }

  try {
    const token = await getGraphToken();
    if (!token) {
      res.json([]);
      return;
    }

    // Use $search for partial display name or email matching
    const params = new URLSearchParams({
      '$search': `"displayName:${q}" OR "mail:${q}"`,
      '$select': 'id,displayName,mail,userPrincipalName',
      '$top': '10',
      '$orderby': 'displayName',
    });

    const graphRes = await fetch(
      `https://graph.microsoft.com/v1.0/users?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          ConsistencyLevel: 'eventual',
        },
      }
    );

    if (!graphRes.ok) {
      res.json([]);
      return;
    }

    const data = await graphRes.json() as { value: GraphUser[] };
    res.json(data.value ?? []);
  } catch {
    res.json([]);
  }
});

export default router;
