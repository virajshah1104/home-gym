/** Calendar dates on this device, written as YYYY-MM-DD. */
export function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Local midnight at the start of that day. */
export function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(date: string, days: number): string {
  const next = parseDate(date)
  next.setDate(next.getDate() + days)
  return localDate(next)
}

/** The Monday of that date's week. */
export function weekStartOf(date: string): string {
  return addDays(date, -((parseDate(date).getDay() + 6) % 7))
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
): string {
  return parseDate(date).toLocaleDateString(undefined, options)
}
