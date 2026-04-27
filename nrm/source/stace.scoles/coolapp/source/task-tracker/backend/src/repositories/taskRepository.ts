import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../db/connection';
import { Task, CreateTaskInput, UpdateTaskInput, TaskSummary } from '../types/task';

export interface TaskFilters {
  status?: string[];
  assignee?: string[];
  priority?: string[];
  search?: string;
  sortBy?: 'priority' | 'due_date' | 'status' | 'created_at';
  sortOrder?: 'asc' | 'desc';
}

interface TaskRow extends RowDataPacket, Task {}

interface SummaryRow extends RowDataPacket {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
}

const ALLOWED_SORT_COLUMNS = ['priority', 'due_date', 'status', 'created_at'] as const;
const ALLOWED_SORT_ORDERS = ['asc', 'desc'] as const;

function sanitizeSort(sortBy?: string, sortOrder?: string) {
  const column = ALLOWED_SORT_COLUMNS.includes(sortBy as typeof ALLOWED_SORT_COLUMNS[number])
    ? sortBy!
    : 'created_at';
  const order = ALLOWED_SORT_ORDERS.includes(sortOrder as typeof ALLOWED_SORT_ORDERS[number])
    ? sortOrder!.toUpperCase()
    : 'DESC';
  return { column, order };
}

type ParamValue = string | number | null;

export async function findAll(filters: TaskFilters = {}): Promise<Task[]> {
  const conditions: string[] = [];
  const params: ParamValue[] = [];

  if (filters.status && filters.status.length > 0) {
    const placeholders = filters.status.map(() => '?').join(', ');
    conditions.push(`status IN (${placeholders})`);
    params.push(...filters.status);
  }

  if (filters.assignee && filters.assignee.length > 0) {
    const placeholders = filters.assignee.map(() => '?').join(', ');
    conditions.push(`assignee IN (${placeholders})`);
    params.push(...filters.assignee);
  }

  if (filters.priority && filters.priority.length > 0) {
    const placeholders = filters.priority.map(() => '?').join(', ');
    conditions.push(`priority IN (${placeholders})`);
    params.push(...filters.priority);
  }

  if (filters.search) {
    conditions.push(`(title LIKE ? OR description LIKE ?)`);
    const term = `%${filters.search}%`;
    params.push(term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { column, order } = sanitizeSort(filters.sortBy, filters.sortOrder);

  const sql = `SELECT * FROM tasks ${whereClause} ORDER BY ${column} ${order}`;
  const [rows] = await pool.execute<TaskRow[]>(sql, params);
  return rows;
}

export async function findById(id: number): Promise<Task | null> {
  const [rows] = await pool.execute<TaskRow[]>(
    'SELECT * FROM tasks WHERE id = ?',
    [id],
  );
  return rows[0] ?? null;
}

export async function create(input: CreateTaskInput, createdBy: string): Promise<Task> {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tasks (title, description, priority, assignee, due_date, created_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.title,
      input.description ?? null,
      input.priority ?? 'Medium',
      input.assignee ?? null,
      input.due_date ?? null,
      createdBy,
    ],
  );

  const created = await findById(result.insertId);
  if (!created) {
    throw new Error('Failed to retrieve created task');
  }
  return created;
}

export async function update(id: number, input: UpdateTaskInput): Promise<Task | null> {
  const fields: string[] = [];
  const params: ParamValue[] = [];

  if (input.title !== undefined) {
    fields.push('title = ?');
    params.push(input.title);
  }
  if (input.description !== undefined) {
    fields.push('description = ?');
    params.push(input.description);
  }
  if (input.priority !== undefined) {
    fields.push('priority = ?');
    params.push(input.priority);
  }
  if (input.assignee !== undefined) {
    fields.push('assignee = ?');
    params.push(input.assignee);
  }
  if (input.due_date !== undefined) {
    fields.push('due_date = ?');
    params.push(input.due_date);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  params.push(id);
  const sql = `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`;
  const [result] = await pool.execute<ResultSetHeader>(sql, params);

  if (result.affectedRows === 0) {
    return null;
  }
  return findById(id);
}

export async function updateStatus(
  id: number,
  newStatus: Task['status'],
): Promise<Task | null> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE tasks SET status = ? WHERE id = ?',
    [newStatus, id],
  );

  if (result.affectedRows === 0) {
    return null;
  }
  return findById(id);
}

export async function deleteById(id: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    'DELETE FROM tasks WHERE id = ?',
    [id],
  );
  return result.affectedRows > 0;
}

export async function getSummary(): Promise<TaskSummary> {
  const [rows] = await pool.execute<SummaryRow[]>(
    `SELECT
       COUNT(*) AS total,
       SUM(status = 'To Do') AS todo,
       SUM(status = 'In Progress') AS inProgress,
       SUM(status = 'Done') AS done,
       SUM(due_date < CURDATE() AND status != 'Done') AS overdue
     FROM tasks`,
  );

  const row = rows[0];
  return {
    total: Number(row.total),
    todo: Number(row.todo),
    inProgress: Number(row.inProgress),
    done: Number(row.done),
    overdue: Number(row.overdue),
  };
}
