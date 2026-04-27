import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config.js';
import { ADService } from './services/adService.js';
import { translateToLdapFilter } from './services/nlSearchService.js';

validateConfig();

const app = express();
const adService = new ADService();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    const connected = await adService.testConnection();
    res.json({ status: connected ? 'ok' : 'error', ldapConnected: connected });
  } catch {
    res.json({ status: 'error', ldapConnected: false });
  }
});

app.get('/api/users/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (typeof query !== 'string' || query.trim().length < 2) {
      res.json([]);
      return;
    }
    const users = await adService.searchUsers(query);
    res.json(users);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

app.get('/api/users/:samAccountName', async (req, res) => {
  try {
    const { samAccountName } = req.params;
    if (!samAccountName || samAccountName.length > 256) {
      res.status(400).json({ error: 'Invalid username' });
      return;
    }
    const user = await adService.getUserDetail(samAccountName);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(user);
  } catch (err) {
    console.error('User detail error:', err);
    res.status(500).json({ error: 'Failed to get user details' });
  }
});

app.get('/api/groups/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (typeof query !== 'string' || query.trim().length < 2) {
      res.json([]);
      return;
    }
    const groups = await adService.searchGroups(query);
    res.json(groups);
  } catch (err) {
    console.error('Group search error:', err);
    res.status(500).json({ error: 'Failed to search groups' });
  }
});

app.get('/api/groups/detail', async (req, res) => {
  try {
    const dn = req.query.dn;
    if (typeof dn !== 'string' || !dn) {
      res.status(400).json({ error: 'Invalid group DN' });
      return;
    }
    const group = await adService.getGroupDetail(dn);
    if (!group) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    res.json(group);
  } catch (err) {
    console.error('Group detail error:', err);
    res.status(500).json({ error: 'Failed to get group details' });
  }
});

app.get('/api/computers/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (typeof query !== 'string' || query.trim().length < 2) {
      res.json([]);
      return;
    }
    const computers = await adService.searchComputers(query);
    res.json(computers);
  } catch (err) {
    console.error('Computer search error:', err);
    res.status(500).json({ error: 'Failed to search computers' });
  }
});

app.get('/api/computers/:name', async (req, res) => {
  try {
    const { name } = req.params;
    if (!name || name.length > 256) {
      res.status(400).json({ error: 'Invalid computer name' });
      return;
    }
    const computer = await adService.getComputerDetail(name);
    if (!computer) {
      res.status(404).json({ error: 'Computer not found' });
      return;
    }
    res.json(computer);
  } catch (err) {
    console.error('Computer detail error:', err);
    res.status(500).json({ error: 'Failed to get computer details' });
  }
});

app.post('/api/nl-search', async (req, res) => {
  try {
    const { query } = req.body;
    if (typeof query !== 'string' || query.trim().length < 5) {
      res.status(400).json({ error: 'Query must be at least 5 characters' });
      return;
    }

    const { filter, type, description } = await translateToLdapFilter(query.trim());
    console.log(`NL Search: "${query}" -> ${type} filter: ${filter}`);

    let users: unknown[] = [];
    let groups: unknown[] = [];

    if (type === 'users') {
      users = await adService.searchUsersWithFilter(filter);
    } else {
      groups = await adService.searchGroupsWithFilter(filter);
    }

    res.json({ filter, type, description, users, groups });
  } catch (err) {
    console.error('NL search error:', err);
    const message = err instanceof Error ? err.message : 'Failed to process natural language query';
    res.status(500).json({ error: message });
  }
});

app.listen(config.port, () => {
  console.log(`AD Explorer API running on http://localhost:${config.port}`);
});
