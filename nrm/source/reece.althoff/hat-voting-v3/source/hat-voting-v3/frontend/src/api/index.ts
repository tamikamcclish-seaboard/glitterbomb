import type { AppState, Participant, Category, HistoryEntry, VotingMode } from '../types';
import { getPrincipalHeader } from '../auth/principalCache';

const BASE = `${import.meta.env.VITE_API_URL || ''}/api`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const principalHeader = getPrincipalHeader();
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(principalHeader ? { 'x-ms-client-principal': principalHeader } : {}),
      ...init?.headers,
    },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw Object.assign(new Error(body.message ?? res.statusText), { status: res.status, body });
  }
  return res.json() as Promise<T>;
}

// Auth
export const getMe = () => request<Participant>('/me');
export const getState = () => request<AppState>('/state');

// Admin auth
export const adminLogin = () =>
  request<{ ok: boolean }>('/admin/login', { method: 'POST', body: JSON.stringify({}) });
export const adminLogout = () =>
  request<{ ok: boolean }>('/admin/logout', { method: 'POST' });

// Super users
export const getSuperUsers = () => request<import('../types').SuperUser[]>('/admin/super-users');
export const addSuperUser = (email: string) =>
  request<import('../types').SuperUser>('/admin/super-users', { method: 'POST', body: JSON.stringify({ email }) });
export const deleteSuperUser = (id: number) =>
  request<{ ok: boolean }>(`/admin/super-users/${id}`, { method: 'DELETE' });

// Draw
export const drawOne = () => request<{ drawn: string }>('/draw/one', { method: 'POST' });
export const drawAll = () => request<{ drawn: string[] }>('/draw/all', { method: 'POST' });

// Vote
export const castVote = (category_id: number, voted_for_name: string) =>
  request<{ ok: boolean }>('/vote', { method: 'POST', body: JSON.stringify({ category_id, voted_for_name }) });

// Voting controls
export const openVoting = () => request<{ ok: boolean }>('/controls/voting/open', { method: 'POST' });
export const closeVoting = () => request<{ ok: boolean }>('/controls/voting/close', { method: 'POST' });
export const announceWinners = () => request<{ ok: boolean }>('/controls/voting/announce', { method: 'POST' });
export const hideWinners = () => request<{ ok: boolean }>('/controls/voting/hide', { method: 'POST' });
export const setVotingMode = (mode: VotingMode) =>
  request<{ ok: boolean }>('/controls/voting/mode', { method: 'PUT', body: JSON.stringify({ mode }) });
export const setExcludePreviousWinners = (enabled: boolean) =>
  request<{ ok: boolean }>('/controls/settings/exclude-previous-winners', { method: 'PUT', body: JSON.stringify({ enabled }) });
export const setWeek = (week: number) =>
  request<{ ok: boolean }>('/controls/settings/week', { method: 'PUT', body: JSON.stringify({ week }) });

export const getTally = () => request<import('../types').TallyPayload>('/admin/tally');

// Participants
export const getParticipants = () => request<Participant[]>('/participants');
export const addParticipant = (name: string, email?: string, entraId?: string) =>
  request<Participant>('/participants', {
    method: 'POST',
    body: JSON.stringify({ name, email, entraId }),
  });
export const deleteParticipant = (id: number) =>
  request<{ ok: boolean }>(`/participants/${id}`, { method: 'DELETE' });
export const returnParticipant = (id: number) =>
  request<Participant>(`/participants/${id}/return-to-hat`, { method: 'PUT' });
export const markPreviousWinner = (id: number) =>
  request<Participant>(`/participants/${id}/mark-previous-winner`, { method: 'PUT' });
export const unmarkPreviousWinner = (id: number) =>
  request<Participant>(`/participants/${id}/unmark-previous-winner`, { method: 'PUT' });
export const clearHat = () =>
  request<{ ok: boolean }>('/participants/clear-hat', { method: 'POST' });

export interface AdUser {
  id: string;
  displayName: string;
  mail: string | null;
  userPrincipalName: string;
}

export const searchUsers = (q: string) =>
  request<AdUser[]>(`/admin/users/search?q=${encodeURIComponent(q)}`);

// Categories
export const getCategories = () => request<Category[]>('/categories');
export const addCategory = (name: string) =>
  request<Category>('/categories', { method: 'POST', body: JSON.stringify({ name }) });
export const deleteCategory = (id: number) =>
  request<{ ok: boolean }>(`/categories/${id}`, { method: 'DELETE' });
export const renameCategory = (id: number, name: string) =>
  request<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });

// History and export
export const getHistory = () => request<HistoryEntry[]>('/history');
export const closeWeek = () => request<{ week: number; drawn_names: string[]; results: Record<string, string | null> }>('/week/close', { method: 'POST' });
export const resetWeek = () => request<{ ok: boolean }>('/week/reset', { method: 'POST' });
export const wipeWeek = () => request<{ ok: boolean }>('/week/wipe', { method: 'POST' });

export const exportCsv = async (): Promise<void> => {
  const res = await fetch(`${BASE}/export/csv`);
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hat-voting-history.csv';
  a.click();
  URL.revokeObjectURL(url);
};

export const exportRaw = async (): Promise<void> => {
  const res = await fetch(`${BASE}/export/raw`);
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hat-voting-history.json';
  a.click();
  URL.revokeObjectURL(url);
};
