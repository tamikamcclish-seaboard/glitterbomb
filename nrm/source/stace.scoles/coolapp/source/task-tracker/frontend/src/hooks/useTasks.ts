import { useState, useEffect, useCallback } from 'react';
import type { Task, CreateTaskInput, UpdateTaskInput, TaskSummary, TeamMember, TaskFilters } from '../types/task';
import { api } from '../services/api';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<TaskSummary>({ total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 });
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskFilters>({});

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [taskData, summaryData] = await Promise.all([
        api.getTasks(filters),
        api.getSummary(),
      ]);
      setTasks(taskData);
      setSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch {
      // Non-critical — fallback to empty
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const createTask = async (input: CreateTaskInput): Promise<Task> => {
    const task = await api.createTask(input);
    await fetchTasks();
    return task;
  };

  const updateTask = async (id: number, input: UpdateTaskInput): Promise<Task> => {
    const task = await api.updateTask(id, input);
    await fetchTasks();
    return task;
  };

  const changeStatus = async (id: number, newStatus: string): Promise<Task> => {
    const task = await api.changeStatus(id, newStatus);
    await fetchTasks();
    return task;
  };

  const deleteTask = async (id: number): Promise<void> => {
    await api.deleteTask(id);
    await fetchTasks();
  };

  return {
    tasks,
    summary,
    users,
    loading,
    error,
    filters,
    setFilters,
    createTask,
    updateTask,
    changeStatus,
    deleteTask,
    refresh: fetchTasks,
  };
}
