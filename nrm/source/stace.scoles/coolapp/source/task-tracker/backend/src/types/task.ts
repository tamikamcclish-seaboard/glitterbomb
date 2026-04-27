export interface Task {
  id: number;
  title: string;
  description: string | null;
  priority: 'High' | 'Medium' | 'Low';
  status: 'To Do' | 'In Progress' | 'Done';
  assignee: string | null;
  due_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: 'High' | 'Medium' | 'Low';
  assignee?: string;
  due_date?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: 'High' | 'Medium' | 'Low';
  assignee?: string | null;
  due_date?: string | null;
}

export interface TaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
}

export interface AuthUser {
  userId: string;
  userDetails: string;
  identityProvider: string;
  userRoles: string[];
}
