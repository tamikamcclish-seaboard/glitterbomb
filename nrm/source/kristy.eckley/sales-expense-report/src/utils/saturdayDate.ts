/**
 * Saturday-based date utilities for the "Week Ended" field.
 *
 * Rules:
 *   - Default to the most recent Saturday (or today if it IS Saturday).
 *   - User may change to any Saturday within the valid range.
 *   - Valid range: December 1 of the prior year  →  December 31 of the current year.
 */

/** Return the most recent Saturday (inclusive of today if Saturday). */
export function getPreviousSaturday(today: Date = new Date()): Date {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dayOfWeek = d.getDay(); // 0=Sun … 6=Sat
  const diff = dayOfWeek === 6 ? 0 : dayOfWeek + 1; // days back to Saturday
  d.setDate(d.getDate() - diff);
  return d;
}

/** Format a Date as YYYY-MM-DD (for <input type="date">) */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Earliest selectable Saturday: Dec 1 of prior year (or the first Sat on/after). */
export function getMinSaturday(today: Date = new Date()): string {
  const dec1 = new Date(today.getFullYear() - 1, 11, 1); // Dec 1 prior year
  // Advance to the first Saturday on or after Dec 1
  const dayOfWeek = dec1.getDay();
  const diff = (6 - dayOfWeek + 7) % 7; // days until next Saturday
  dec1.setDate(dec1.getDate() + diff);
  return toISODate(dec1);
}

/** Latest selectable Saturday: the last Saturday of December in the current year. */
export function getMaxSaturday(today: Date = new Date()): string {
  const dec31 = new Date(today.getFullYear(), 11, 31);
  const dayOfWeek = dec31.getDay();
  const diff = dayOfWeek === 6 ? 0 : dayOfWeek + 1;
  dec31.setDate(dec31.getDate() - diff);
  return toISODate(dec31);
}

/** Check whether a given YYYY-MM-DD string falls on a Saturday. */
export function isSaturday(dateStr: string): boolean {
  const d = new Date(dateStr + 'T00:00:00');
  return d.getDay() === 6;
}
