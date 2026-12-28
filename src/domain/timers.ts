/**
 * Timers are two timestamps. Everything is worked out from the clock, so locking the
 * phone or closing the app never loses time.
 */
export interface Timer {
  startedAt: string
  endsAt: string
}

const after = (time: string, seconds: number) =>
  new Date(Date.parse(time) + seconds * 1000).toISOString()

export function startTimer(seconds: number, now: string, leadSeconds = 0): Timer {
  const startedAt = after(now, leadSeconds)
  return { startedAt, endsAt: after(startedAt, seconds) }
}

/** Adds time. A timer that has already ended restarts with just the added time. */
export function extendTimer(timer: Timer, seconds: number, now: string): Timer {
  if (Date.parse(timer.endsAt) <= Date.parse(now)) return startTimer(seconds, now)
  return { startedAt: timer.startedAt, endsAt: after(timer.endsAt, seconds) }
}

export function timerState(timer: Timer, nowMs: number) {
  const start = Date.parse(timer.startedAt)
  const end = Date.parse(timer.endsAt)
  const total = end - start
  const remaining = Math.min(total, Math.max(0, end - nowMs))
  return {
    /** Time before the timer starts, for a get-ready countdown. */
    waitingSeconds: Math.ceil(Math.max(0, start - nowMs) / 1000),
    remainingSeconds: Math.ceil(remaining / 1000),
    elapsedSeconds: Math.floor((total - remaining) / 1000),
    totalSeconds: Math.round(total / 1000),
    /** Share of the time left, from 1 down to 0. */
    fraction: total > 0 ? remaining / total : 0,
    done: nowMs >= end,
  }
}

export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const rest = pad(whole % 60)
  return hours ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`
}
