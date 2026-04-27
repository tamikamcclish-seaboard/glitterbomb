/**
 * Simple CRON human-readable parser.
 * Handles "minute hour day month dayOfWeek" (5-part standard CRON).
 * No external library — purpose-built for schedule display only.
 */

const SHORT_DAY: Record<number, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
}

function formatTime(hour: string, minute: string): string | null {
  const h = parseInt(hour, 10)
  const m = parseInt(minute, 10)
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  const period = h >= 12 ? 'PM' : 'AM'
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  const mm = m.toString().padStart(2, '0')
  return `${h12}:${mm} ${period}`
}

function parseDayOfWeek(dow: string): string | null {
  if (dow === '*') return null
  // Handle comma-separated list (e.g., "1,5")
  const parts = dow.split(',')
  const names = parts.map(p => {
    const n = parseInt(p.trim(), 10)
    return SHORT_DAY[n] ?? null
  })
  if (names.some(n => n === null)) return null
  return names.join(', ')
}

export function parseCron(expression: string): string {
  if (!expression) return ''
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5) return `Custom schedule: ${expression}`

  const [minute, hour, , , dayOfWeek] = parts

  const timeStr = hour !== '*' && minute !== '*' ? formatTime(hour, minute) : null
  const daysStr = parseDayOfWeek(dayOfWeek)

  if (timeStr && daysStr) {
    return `Every ${daysStr} at ${timeStr}`
  }
  if (timeStr && dayOfWeek === '*') {
    return `Every day at ${timeStr}`
  }

  return `Custom schedule: ${expression}`
}
