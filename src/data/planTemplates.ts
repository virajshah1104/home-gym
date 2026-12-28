import type { MovementSlot } from '../domain/schemas/exercise.ts'
import type { PlanSlotTemplate, PlanTemplate } from '../domain/schemas/plan.ts'

// Beginners lower every rep slowly, which builds control and makes light weights harder
const compound = {
  sets: 3,
  reps: [8, 12],
  holdSeconds: 30,
  restSeconds: 90,
  lowerSeconds: 3,
}
const accessory = { ...compound, sets: 2, reps: [10, 15], restSeconds: 60 }
const core = { ...compound, restSeconds: 60 }

function slot(
  id: string,
  label: string,
  movement: MovementSlot,
  preferred: string[],
  prescription: typeof compound,
  fallbackSlots: MovementSlot[] = [],
): PlanSlotTemplate {
  const [low, high] = prescription.reps
  return {
    id,
    label,
    slot: movement,
    fallbackSlots,
    preferred,
    prescription: { ...prescription, reps: [low, high] },
  }
}

export const beginnerAbc: PlanTemplate = {
  id: 'beginner-abc',
  name: 'Beginner full body A/B/C',
  days: [
    {
      id: 'a',
      name: 'Workout A',
      slots: [
        slot(
          'a-squat',
          'Squat',
          'squat',
          ['db-goblet-squat', 'leg-press', 'barbell-back-squat', 'band-squat'],
          compound,
        ),
        slot(
          'a-press',
          'Chest press',
          'horizontal_push',
          [
            'db-bench-press',
            'chest-press-machine',
            'barbell-bench-press',
            'db-floor-press',
            'band-chest-press',
            'push-up',
          ],
          compound,
        ),
        slot(
          'a-row',
          'Row',
          'horizontal_pull',
          [
            'seated-cable-row',
            'db-one-arm-row',
            'row-machine',
            'db-bent-over-row',
            'band-seated-row',
          ],
          compound,
        ),
        slot('a-core', 'Core', 'core', ['dead-bug', 'plank'], core),
      ],
    },
    {
      id: 'b',
      name: 'Workout B',
      slots: [
        slot(
          'b-hinge',
          'Hinge',
          'hinge',
          [
            'db-romanian-deadlift',
            'barbell-romanian-deadlift',
            'cable-pull-through',
            'band-good-morning',
            'glute-bridge',
          ],
          compound,
        ),
        slot(
          'b-shoulder-press',
          'Shoulder press',
          'vertical_push',
          [
            'db-seated-shoulder-press',
            'shoulder-press-machine',
            'db-standing-shoulder-press',
            'band-shoulder-press',
          ],
          compound,
        ),
        slot(
          'b-pulldown',
          'Pulldown',
          'vertical_pull',
          [
            'lat-pulldown',
            'band-lat-pulldown',
            'band-assisted-pull-up',
            'db-pullover',
            'db-floor-pullover',
          ],
          compound,
          ['horizontal_pull'],
        ),
        slot('b-arms', 'Arms', 'arms', ['db-curl', 'cable-curl', 'band-curl'], accessory),
      ],
    },
    {
      id: 'c',
      name: 'Workout C',
      slots: [
        slot(
          'c-lunge',
          'Lunge',
          'lunge',
          ['db-reverse-lunge', 'db-split-squat', 'bodyweight-reverse-lunge'],
          compound,
        ),
        slot(
          'c-incline-press',
          'Incline press or push-up',
          'horizontal_push',
          ['db-incline-press', 'incline-push-up', 'push-up'],
          compound,
        ),
        slot(
          'c-row',
          'Row variation',
          'horizontal_pull',
          [
            'db-chest-supported-row',
            'row-machine',
            'band-face-pull',
            'db-bent-over-row',
            'band-seated-row',
          ],
          compound,
        ),
        slot(
          'c-core',
          'Core',
          'core',
          ['side-plank', 'pallof-press', 'reverse-crunch'],
          core,
        ),
      ],
    },
  ],
}
