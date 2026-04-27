import type { ADUser, ExercisePlan, ExercisePlanWithId, ExerciseSummary, WorkbookData } from '../types';

const BASE = '/api/exercises';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || response.statusText);
  }
  return response.json() as Promise<T>;
}

export async function fetchExercises(): Promise<ExerciseSummary[]> {
  return request<ExerciseSummary[]>(BASE);
}

export async function fetchExercise(id: number): Promise<ExercisePlanWithId> {
  return request<ExercisePlanWithId>(`${BASE}/${id}`);
}

export async function createExercise(plan: Partial<ExercisePlan>): Promise<ExercisePlanWithId> {
  return request<ExercisePlanWithId>(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(plan),
  });
}

export async function updateExercise(id: number, plan: ExercisePlan): Promise<ExercisePlanWithId> {
  return request<ExercisePlanWithId>(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(plan),
  });
}

export async function deleteExercise(id: number): Promise<void> {
  const response = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || response.statusText);
  }
}

export async function refreshData(): Promise<void> {
  const response = await fetch('/api/refresh-data', { method: 'POST' });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || response.statusText);
  }
}

export async function fetchVpgLayout(): Promise<WorkbookData> {
  return request<WorkbookData>('/api/vpg-layout');
}

export async function searchUsers(query: string): Promise<ADUser[]> {
  return request<ADUser[]>(`/api/users?q=${encodeURIComponent(query)}`);
}

export async function sendDrRequest(to: string, subject: string, body: string): Promise<void> {
  await request<{ ok: boolean }>('/api/send-dr-request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, subject, body }),
  });
}
