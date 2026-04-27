import type { Response } from 'express';

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function sendError(res: Response, error: unknown, defaultStatus = 500): void {
  console.error('Error:', error);

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ error: error.message });
  } else if (error instanceof Error) {
    res.status(defaultStatus).json({ error: error.message });
  } else {
    res.status(defaultStatus).json({ error: 'An unexpected error occurred' });
  }
}
