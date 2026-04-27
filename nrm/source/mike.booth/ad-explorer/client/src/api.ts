import type { UserSummary, UserDetail, GroupSummary, GroupDetail, ComputerSummary, ComputerDetail, NLSearchResponse } from './types';

const BASE = '/api';

export async function searchUsers(query: string): Promise<UserSummary[]> {
  const res = await fetch(`${BASE}/users/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

export async function getUserDetail(samAccountName: string): Promise<UserDetail> {
  const res = await fetch(`${BASE}/users/${encodeURIComponent(samAccountName)}`);
  if (!res.ok) throw new Error('Failed to load user');
  return res.json();
}

export async function searchGroups(query: string): Promise<GroupSummary[]> {
  const res = await fetch(`${BASE}/groups/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Group search failed');
  return res.json();
}

export async function getGroupDetail(dn: string): Promise<GroupDetail> {
  const res = await fetch(`${BASE}/groups/detail?dn=${encodeURIComponent(dn)}`);
  if (!res.ok) throw new Error('Failed to load group');
  return res.json();
}

export async function searchComputers(query: string): Promise<ComputerSummary[]> {
  const res = await fetch(`${BASE}/computers/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Computer search failed');
  return res.json();
}

export async function getComputerDetail(name: string): Promise<ComputerDetail> {
  const res = await fetch(`${BASE}/computers/${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error('Failed to load computer');
  return res.json();
}

export async function checkHealth(): Promise<{ status: string; ldapConnected: boolean }> {
  const res = await fetch(`${BASE}/health`);
  return res.json();
}

export async function nlSearch(query: string): Promise<NLSearchResponse> {
  const res = await fetch(`${BASE}/nl-search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Search failed' }));
    throw new Error(data.error || 'Search failed');
  }
  return res.json();
}
