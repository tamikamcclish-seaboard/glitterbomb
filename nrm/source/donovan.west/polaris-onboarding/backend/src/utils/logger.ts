/**
 * @module logger
 * Winston structured logging with correlation ID support.
 */
import winston from 'winston';
import { config } from './config.js';

const { combine, timestamp, json, colorize, printf, errors } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ timestamp, level, message, module, correlationId, ...rest }) => {
    const mod = module ? `[${module}]` : '';
    const cid = correlationId ? `(${correlationId})` : '';
    const extra = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : '';
    return `${timestamp} ${level} ${mod}${cid} ${message}${extra}`;
  })
);

const prodFormat = combine(
  timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
  errors({ stack: true }),
  json()
);

export const logger = winston.createLogger({
  level: config.logLevel,
  format: config.nodeEnv === 'development' ? devFormat : prodFormat,
  defaultMeta: { serviceName: 'polaris-onboarding-api' },
  transports: [new winston.transports.Console()],
});
