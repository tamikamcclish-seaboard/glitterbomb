/**
 * Formats a raw user/participant name for display.
 *
 * - If the value looks like an email address (contains "@"), the local part
 *   before "@" is split on "." and each segment is title-cased, then joined
 *   with a space — e.g. "reece.althoff@company.com" → "Reece Althoff".
 * - A single word before "@" (no dot) is simply capitalised — e.g.
 *   "reece@company.com" → "Reece".
 * - Any value without "@" is returned as-is.
 * - An empty string is returned as-is.
 */
export function formatDisplayName(name: string): string {
  if (!name) return name;

  const atIndex = name.indexOf('@');
  if (atIndex === -1) return name;

  const localPart = name.substring(0, atIndex);
  return localPart
    .split('.')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}
