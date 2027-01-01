import { useState, type ReactNode } from 'react'
import {
  difficultyLabels,
  muscleLabels,
  slotLabels,
  type Exercise,
  type Muscle,
} from '../../domain/schemas/exercise.ts'
import { Button } from '../../ui/Button.tsx'
import { DemoPlayer } from '../../ui/DemoPlayer.tsx'
import { MuscleMap } from '../../ui/MuscleMap.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { useAppData } from '../app/appData.ts'
import { demoFor, gearFor, guideFor } from './content.ts'

const tabs = { how: 'How to', mistakes: 'Mistakes', muscles: 'Muscles' }
type Tab = keyof typeof tabs

interface Props {
  exercise: Exercise
  lowerSeconds?: number
  weight?: string
  /** The rest timer, so it stays in sight while reading. */
  rest?: string
  /** Extra buttons at the end, such as editing your own exercise. */
  actions?: ReactNode
}

/** Everything about doing one exercise. Open while `exercise` is set. */
export function GuideSheet({
  exercise,
  onClose,
  ...props
}: Omit<Props, 'exercise'> & { exercise: Exercise | undefined; onClose: () => void }) {
  return (
    <Sheet title={exercise?.name ?? ''} open={exercise !== undefined} onClose={onClose}>
      {exercise && <Guide exercise={exercise} {...props} />}
    </Sheet>
  )
}

const muscleList = (muscles: Muscle[]) =>
  muscles.map((muscle) => muscleLabels[muscle]).join(', ') || '—'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-accent mb-1 text-xs font-bold tracking-wider uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Guide({ exercise, lowerSeconds = 3, weight, rest, actions }: Props) {
  const { data } = useAppData()
  const [tab, setTab] = useState<Tab>('how')
  const [paused, setPaused] = useState(false)

  const units = data.profile?.units ?? 'lb'
  const items = data.equipment.filter(
    (i) => i.profileId === data.settings.activeEquipmentProfileId,
  )
  const demo = demoFor(exercise)
  const guide = guideFor(exercise)
  const gear = gearFor(exercise, items, units)
  const steps = guide?.steps ?? exercise.cues
  const mistakes = guide?.mistakes ?? exercise.mistakes
  const fill = (text: string) => text.replace('{lower}', String(lowerSeconds))
  const bullets = (lines: string[]) => (
    <ul className="list-disc space-y-1 pl-5">
      {lines.map((line) => (
        <li key={line}>{fill(line)}</li>
      ))}
    </ul>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface sticky top-0 z-10 flex flex-col gap-2 pb-2">
        {rest && <p className="text-accent font-bold tabular-nums">{rest}</p>}
        <div role="tablist" aria-label="Guide" className="grid grid-cols-3 gap-2">
          {(Object.keys(tabs) as Tab[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`min-h-11 rounded-full border text-sm font-semibold ${
                tab === key ? 'border-accent bg-accent text-on-accent' : 'border-line'
              }`}
              onClick={() => setTab(key)}
            >
              {tabs[key]}
            </button>
          ))}
        </div>
      </div>

      {!exercise.reviewed && (
        <p className="border-warn text-warn rounded-xl border p-3">
          Unreviewed. Check the movement with a source you trust before trying it.
        </p>
      )}

      <div role="tabpanel" aria-label={tabs[tab]} className="flex flex-col gap-4">
        {tab === 'how' && (
          <>
            {demo ? (
              <div className="flex flex-col items-end gap-1">
                <DemoPlayer
                  demo={demo}
                  lowerSeconds={lowerSeconds}
                  weight={weight}
                  paused={paused}
                  className="bg-bg h-52 w-full rounded-2xl"
                />
                <Button onClick={() => setPaused(!paused)}>
                  {paused ? 'Play' : 'Pause'}
                </Button>
              </div>
            ) : (
              <p className="text-muted border-line rounded-xl border border-dashed p-3">
                There’s no drawing for this exercise yet.
              </p>
            )}
            {gear.length > 0 && (
              <Section title="Your gear">
                <ul className="space-y-2">
                  {gear.map((item) => (
                    <li key={item.name}>
                      <p className="font-semibold">{item.name}</p>
                      {item.note && <p className="text-muted text-sm">{item.note}</p>}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            {guide && <Section title="Setup">{bullets(guide.setup)}</Section>}
            {steps.length > 0 ? (
              <Section title="Do it">
                <ol className="list-decimal space-y-1 pl-5">
                  {steps.map((step) => (
                    <li key={step}>{fill(step)}</li>
                  ))}
                </ol>
              </Section>
            ) : (
              <p className="text-muted">No written steps yet.</p>
            )}
            {guide && <Section title="Breathing">{guide.breathing}</Section>}
            <p className="text-muted text-sm">Stop if something hurts sharply.</p>
          </>
        )}

        {tab === 'mistakes' &&
          (mistakes.length > 0 ? (
            <Section title="Common mistakes">{bullets(mistakes)}</Section>
          ) : (
            <p className="text-muted">No common mistakes listed yet.</p>
          ))}

        {tab === 'muscles' && (
          <>
            <MuscleMap
              primary={exercise.primaryMuscles}
              secondary={exercise.secondaryMuscles}
              className="h-64 w-full"
            />
            <Section title="Main muscles">{muscleList(exercise.primaryMuscles)}</Section>
            <Section title="Also working (dimmer)">
              {muscleList(exercise.secondaryMuscles)}
            </Section>
            <p className="text-muted text-sm">
              {slotLabels[exercise.slot]} · {difficultyLabels[exercise.difficulty]}
            </p>
          </>
        )}
      </div>
      {actions}
    </div>
  )
}
