import * as taskRepository from '../repositories/taskRepository';
import { CreateTaskInput, UpdateTaskInput, Task, TaskSummary } from '../types/task';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const VALID_PRIORITIES = ['High', 'Medium', 'Low'] as const;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  'To Do': ['In Progress'],
  'In Progress': ['Done', 'To Do'],
  'Done': ['In Progress'],
};

function isValidISODate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !isNaN(date.getTime());
}

export function validateCreateInput(input: CreateTaskInput): void {
  if (!input.title || input.title.trim().length === 0) {
    throw new ValidationError('Title is required and cannot be empty');
  }
  if (input.title.trim().length > 200) {
    throw new ValidationError('Title must be 200 characters or fewer');
  }
  if (input.description !== undefined && input.description.length > 2000) {
    throw new ValidationError('Description must be 2000 characters or fewer');
  }
  if (input.priority !== undefined && !VALID_PRIORITIES.includes(input.priority)) {
    throw new ValidationError(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  }
  if (input.due_date !== undefined && !isValidISODate(input.due_date)) {
    throw new ValidationError('Due date must be a valid date in YYYY-MM-DD format');
  }
  if (input.assignee !== undefined && input.assignee.trim().length === 0) {
    throw new ValidationError('Assignee cannot be an empty string');
  }
}

export function validateUpdateInput(input: UpdateTaskInput): void {
  if (input.title !== undefined) {
    if (input.title.trim().length === 0) {
      throw new ValidationError('Title cannot be empty');
    }
    if (input.title.trim().length > 200) {
      throw new ValidationError('Title must be 200 characters or fewer');
    }
  }
  if (input.description !== undefined && input.description !== null && input.description.length > 2000) {
    throw new ValidationError('Description must be 2000 characters or fewer');
  }
  if (input.priority !== undefined && input.priority !== null && !VALID_PRIORITIES.includes(input.priority)) {
    throw new ValidationError(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  }
  if (input.due_date !== undefined && input.due_date !== null && !isValidISODate(input.due_date)) {
    throw new ValidationError('Due date must be a valid date in YYYY-MM-DD format');
  }
  if (input.assignee !== undefined && input.assignee !== null && input.assignee.trim().length === 0) {
    throw new ValidationError('Assignee cannot be an empty string');
  }
}

export function validateStatusTransition(currentStatus: string, newStatus: string): void {
  const allowed = ALLOWED_TRANSITIONS[currentStatus];
  if (!allowed || !allowed.includes(newStatus)) {
    throw new ValidationError(`Cannot transition from '${currentStatus}' to '${newStatus}'`);
  }
}

export async function getAllTasks(filters: taskRepository.TaskFilters): Promise<Task[]> {
  return taskRepository.findAll(filters);
}

export async function getTaskById(id: number): Promise<Task | null> {
  return taskRepository.findById(id);
}

export async function createTask(input: CreateTaskInput, createdBy: string): Promise<Task> {
  validateCreateInput(input);
  return taskRepository.create(input, createdBy);
}

export async function updateTask(id: number, input: UpdateTaskInput): Promise<Task | null> {
  validateUpdateInput(input);
  const existing = await taskRepository.findById(id);
  if (!existing) return null;
  return taskRepository.update(id, input);
}

export async function changeStatus(id: number, newStatus: string): Promise<Task | null> {
  const existing = await taskRepository.findById(id);
  if (!existing) return null;
  validateStatusTransition(existing.status, newStatus);
  return taskRepository.updateStatus(id, newStatus as Task['status']);
}

export async function deleteTask(id: number): Promise<boolean> {
  return taskRepository.deleteById(id);
}

export async function getTaskSummary(): Promise<TaskSummary> {
  return taskRepository.getSummary();
}
