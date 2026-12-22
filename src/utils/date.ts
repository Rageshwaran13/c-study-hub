export const APP_TIMEZONE = 'Asia/Kolkata'

export function getTodayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function formatISTDate(input: string | Date | null | undefined): string {
  if (!input) return '—'
  const date = typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? new Date(`${input}T00:00:00+05:30`)
    : new Date(input)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatISTDateTime(input: string | Date | null | undefined): string {
  if (!input) return 'No activity yet'
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatISTHeaderDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now)
}

export function getLastNDaysIST(days: number, now: Date = new Date()): Array<{ date: string; label: string }> {
  const result: Array<{ date: string; label: string }> = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000)
    const iso = getTodayIST(d)
    const label = new Intl.DateTimeFormat('en-IN', {
      timeZone: APP_TIMEZONE,
      day: 'numeric',
      month: 'short',
    }).format(d)
    result.push({ date: iso, label })
  }
  return result
}

export function isDeadlinePassed(deadline: string | null | undefined, now: Date = new Date()): boolean {
  if (!deadline) return false
  return deadline < getTodayIST(now)
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
