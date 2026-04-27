// src/services/auditService.ts
// In-memory audit log per SPEC F20–F22 and NF3.
// Session-only — not persisted (NF7 PoC scope).
// Hidden internal array — only getAuditLog() + logEvent() are exported.

import type { AuditLogEntry, Precision } from '../types';

const log: AuditLogEntry[] = [];

export function logEvent(entry: Omit<AuditLogEntry, 'timestamp'>): void {
  log.push({
    ...entry,
    timestamp: new Date().toISOString(),
  });
}

export function getAuditLog(): Readonly<AuditLogEntry[]> {
  return log;
}

export function clearAuditLog(): void {
  log.length = 0;
}

// Convenience helpers

export function logConversion(
  itemId: string,
  inputKg: number,
  outputLbs: number,
  precision: Precision,
): void {
  logEvent({ eventType: 'conversion', itemId, inputKg, outputLbs, precision, success: true });
}

export function logEdiGeneration(
  ediType: '855' | '810',
  precision: Precision,
  success: boolean,
  errorMessage?: string,
): void {
  logEvent({
    eventType: 'edi',
    precision,
    success,
    detail: `EDI ${ediType}`,
    errorMessage,
  });
}

export function logExport(
  format: 'xlsx' | 'docx' | 'pdf',
  precision: Precision,
  success: boolean,
  errorMessage?: string,
): void {
  logEvent({
    eventType: 'export',
    precision,
    success,
    detail: `Export ${format}`,
    errorMessage,
  });
}
