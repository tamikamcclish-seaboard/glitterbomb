/**
 * @module utils/logger
 * @description Application-wide structured logger built on Pino.
 * Uses `pino-pretty` for human-readable output in development.
 * All log entries include `serviceName: 'todo-api'` for identification
 * in centralized logging systems.
 */
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  formatters: {
    level: (label) => ({ level: label }),
  },
  base: {
    serviceName: 'todo-api',
  },
});

export default logger;
