import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { repAt, type Demo } from '../domain/pose.ts'
import { ExerciseFigure } from './ExerciseFigure.tsx'

const motionQuery = '(prefers-reduced-motion: reduce)'

function useReducedMotion() {
  return useSyncExternalStore(
    (changed) => {
      const media = matchMedia(motionQuery)
      media.addEventListener('change', changed)
      return () => media.removeEventListener('change', changed)
    },
    () => matchMedia(motionQuery).matches,
    () => false,
  )
}

/**
 * Loops a demo at the real tempo. With Reduce Motion on, it shows the start and end
 * positions side by side instead.
 */
export function DemoPlayer({
  demo,
  lowerSeconds,
  weight,
  paused = false,
  className = '',
}: {
  demo: Demo
  lowerSeconds: number
  weight?: string
  paused?: boolean
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  const [seconds, setSeconds] = useState(0)
  const elapsed = useRef(0)

  useEffect(() => {
    if (paused || reducedMotion) return
    let frame = 0
    let last: number | undefined
    const tick = (time: number) => {
      // About 30 frames a second is smooth enough and easier on the battery
      if (last === undefined || time - last >= 32) {
        elapsed.current += last === undefined ? 0 : Math.min(time - last, 100) / 1000
        last = time
        setSeconds(elapsed.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, reducedMotion])

  const weightLabel = weight && (
    <span className="text-accent absolute top-1 right-2 text-sm font-bold">
      {demo.dumbbells.length > 1 ? `${demo.dumbbells.length} × ${weight}` : weight}
    </span>
  )

  if (reducedMotion) {
    const startLift = demo.start === 'lifted' ? 1 : 0
    return (
      <span className={`relative flex gap-2 ${className}`}>
        {[startLift, 1 - startLift].map((lift, index) => (
          <span key={lift} className="flex min-w-0 flex-1 flex-col">
            <ExerciseFigure demo={demo} lift={lift} className="min-h-0 w-full flex-1" />
            <span className="text-muted text-center text-xs">
              {index === 0 ? 'Start' : 'Finish'}
            </span>
          </span>
        ))}
        {weightLabel}
      </span>
    )
  }

  const rep = repAt(demo, seconds, lowerSeconds)
  const lowerWord = demo.labels?.lower ?? 'Lower'
  const phaseText = {
    lower: demo.hold ? lowerWord : `${lowerWord} · ${lowerSeconds} s`,
    lift: demo.labels?.lift ?? 'Lift',
    hold: 'Hold',
    pause: '',
  }
  return (
    <span className={`relative block ${className}`}>
      <ExerciseFigure demo={demo} lift={rep.lift} className="size-full" />
      {weightLabel}
      <span
        className="text-accent absolute top-1 left-2 text-xs font-bold uppercase"
        aria-hidden="true"
      >
        {phaseText[rep.phase]}
      </span>
    </span>
  )
}
