/**
 * @module utils/prisma
 * @description Singleton Prisma client instance shared across the application.
 * Configured with event-based logging that forwards Prisma warnings and errors
 * to the application {@link module:utils/logger logger}.
 */
import { PrismaClient } from '@prisma/client';
import logger from './logger.js';

const prisma = new PrismaClient({
  log: [
    { emit: 'event', level: 'query' },
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
  ],
});

prisma.$on('error', (e: { message: string }) => {
  logger.error({ prismaError: e.message }, 'Prisma error');
});

prisma.$on('warn', (e: { message: string }) => {
  logger.warn({ prismaWarn: e.message }, 'Prisma warning');
});

export default prisma;
