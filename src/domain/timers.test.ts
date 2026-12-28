import { expect, it } from 'vitest'
import { extendTimer, formatClock, startTimer, timerState } from './timers.ts'

const NOW = '2026-03-01T12:00:00.000Z'
const at = (seconds: number) => Date.parse(NOW) + seconds * 1000

it('works out rest from timestamps, however long the app was away', () => {
  const rest = startTimer(90, NOW)
  expect(timerState(rest, at(0))).toMatchObject({ remainingSeconds: 90, fraction: 1 })
  // Nothing ran while the phone was locked for a minute
  expect(timerState(rest, at(60))).toMatchObject({
    remainingSeconds: 30,
    elapsedSeconds: 60,
    done: false,
  })
  expect(timerState(rest, at(600))).toMatchObject({
    remainingSeconds: 0,
    fraction: 0,
    done: true,
  })
})

it('adds time to a running timer, or restarts a finished one', () => {
  const rest = startTimer(60, NOW)
  const longer = extendTimer(rest, 30, new Date(at(10)).toISOString())
  expect(timerState(longer, at(10))).toMatchObject({
    remainingSeconds: 80,
    totalSeconds: 90,
  })
  const restarted = extendTimer(rest, 30, new Date(at(100)).toISOString())
  expect(timerState(restarted, at(100))).toMatchObject({
    remainingSeconds: 30,
    fraction: 1,
  })
})

it('counts down a lead-in before a hold starts', () => {
  const hold = startTimer(30, NOW, 5)
  expect(timerState(hold, at(2))).toMatchObject({
    waitingSeconds: 3,
    elapsedSeconds: 0,
  })
  expect(timerState(hold, at(15))).toMatchObject({
    waitingSeconds: 0,
    elapsedSeconds: 10,
  })
})

it('formats a clock', () => {
  expect(formatClock(75)).toBe('1:15')
  expect(formatClock(3725)).toBe('1:02:05')
})
