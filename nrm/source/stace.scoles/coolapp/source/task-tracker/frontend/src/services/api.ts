import type { Task, CreateTaskInput, UpdateTaskInput, TaskSummary, TeamMember, TaskFilters } from '../types/task';

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error || `Request failed with status ${response.status}`);
  }

  // Handle 204 No Content (delete)
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json();
}

function buildQueryString(filters: TaskFilters): string {
  const params = new URLSearchParams();
  if (filters.status?.length) params.set('status', filters.status.join(','));
  if (filters.assignee?.length) params.set('assignee', filters.assignee.join(','));
  if (filters.priority?.length) params.set('priority', filters.priority.join(','));
  if (filters.search) params.set('search', filters.search);
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  getTasks: (filters: TaskFilters = {}): Promise<Task[]> =>
    request<Task[]>(`/tasks${buildQueryString(filters)}`),

  getTask: (id: number): Promise<Task> =>
    request<Task>(`/tasks/${id}`),

  createTask: (input: CreateTaskInput): Promise<Task> =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) }),

  updateTask: (id: number, input: UpdateTaskInput): Promise<Task> =>
    request<Task>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(input) }),

  changeStatus: (id: number, status: string): Promise<Task> =>
    request<Task>(`/tasks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  deleteTask: (id: number): Promise<void> =>
    request<void>(`/tasks/${id}`, { method: 'DELETE' }),

  getSummary: (): Promise<TaskSummary> =>
    request<TaskSummary>('/tasks/summary'),

  getUsers: (): Promise<TeamMember[]> =>
    request<TeamMember[]>('/users'),
};
