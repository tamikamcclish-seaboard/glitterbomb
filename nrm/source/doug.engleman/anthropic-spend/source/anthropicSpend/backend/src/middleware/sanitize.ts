/**
 * Redacts any Anthropic admin key patterns from strings before logging or responding.
 */
export function sanitize(str: string): string {
  return str.replace(/sk-ant-admin[A-Za-z0-9_\-]*/gi, '[REDACTED]');
}
