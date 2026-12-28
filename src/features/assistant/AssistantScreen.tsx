import { useState } from 'react'
import { buildPrompt } from '../../ai/prompt.ts'
import { parseProposal } from '../../ai/parse.ts'
import { reviewProposal, type ProposalReview } from '../../ai/review.ts'
import { nowIso } from '../../domain/ids.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Field } from '../../ui/Field.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'
import { ProfileSwitcher } from '../equipment/ProfileSwitcher.tsx'

interface Pending {
  summary: string
  review: ProposalReview
  profileId: string
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

export function AssistantScreen() {
  const { store, data } = useAppData()
  const profileId = data.settings.activeEquipmentProfileId
  const [request, setRequest] = useState('')
  const [copied, setCopied] = useState<string>()
  const [reply, setReply] = useState('')
  const [pending, setPending] = useState<Pending>()
  const [error, setError] = useState<string>()
  const [status, setStatus] = useState<string>()
  const prompt = buildPrompt(data, request)
  // A preview built for one profile must not be applied while viewing another
  const shown = pending?.profileId === profileId ? pending : undefined

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied('Copied. Paste it into your AI assistant.')
    } catch {
      setCopied('Couldn’t copy. Open “What gets sent” and copy it by hand.')
    }
  }

  const preview = () => {
    setStatus(undefined)
    setPending(undefined)
    const parsed = parseProposal(reply)
    if (!parsed.ok) return setError(parsed.error)
    setError(undefined)
    setPending({
      summary: parsed.proposal.summary,
      review: reviewProposal(parsed.proposal, data, nowIso()),
      profileId,
    })
  }

  const clear = (note: string) => {
    setPending(undefined)
    setReply('')
    setStatus(note)
  }

  const approve = async ({ summary, review }: Pending) => {
    try {
      await store.applyChange({ summary, writes: review.writes, appliedAt: nowIso() })
      setError(undefined)
      clear('Applied.')
    } catch (reason) {
      setPending(undefined)
      setError(`${message(reason)} Preview the reply again.`)
    }
  }

  const undo = async () => {
    try {
      await store.undoLastChange()
      setError(undefined)
      setStatus('Undone.')
    } catch (reason) {
      setError(message(reason))
    }
  }

  return (
    <Screen title="AI assistant" back={{ to: '/settings', label: 'Settings' }}>
      <ProfileSwitcher />
      <Card title="1. Ask">
        <div className="flex flex-col gap-3 pt-2">
          <Field
            label="What should it do?"
            hint="For example: add a pull-up bar, or paste a product link."
          >
            <textarea
              className={`${inputClass} min-h-24 py-2`}
              value={request}
              maxLength={2000}
              onChange={(e) => {
                setRequest(e.target.value)
                setCopied(undefined)
              }}
            />
          </Field>
          <Button variant="primary" onClick={() => void copy()}>
            Copy prompt
          </Button>
          {copied && <p role="status">{copied}</p>}
          <details>
            <summary className="min-h-11 cursor-pointer">What gets sent</summary>
            <p className="mb-2 text-sm">
              Your goal, experience level, this equipment, the plan and exercise names. No
              name, body details, health notes, schedule or diet.
            </p>
            <textarea
              readOnly
              aria-label="Prompt"
              className={`${inputClass} min-h-48 py-2 font-mono text-xs`}
              value={prompt}
            />
          </details>
        </div>
      </Card>

      <Card title="2. Paste the reply">
        <div className="flex flex-col gap-3 pt-2">
          <textarea
            aria-label="AI reply"
            className={`${inputClass} min-h-32 py-2 font-mono text-xs`}
            value={reply}
            placeholder='{"format": "home-gym-proposal", …}'
            onChange={(e) => {
              setReply(e.target.value)
              setPending(undefined)
              setError(undefined)
            }}
          />
          <Button disabled={!reply.trim()} onClick={preview}>
            Preview changes
          </Button>
        </div>
      </Card>

      {error && (
        <p role="alert" className="whitespace-pre-line text-red-400">
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}

      {shown && (
        <Card title="3. Review">
          <p className="text-white">{shown.summary}</p>
          <ul className="my-3 flex flex-col gap-3">
            {shown.review.preview.map((item, index) => (
              <li key={index} className="border-line rounded-lg border p-3">
                <p className="font-semibold text-white">{item.title}</p>
                {item.lines.map((line, i) => (
                  <p key={i} className="text-sm break-words">
                    {line}
                  </p>
                ))}
              </li>
            ))}
          </ul>
          {shown.review.errors.length > 0 && (
            <ul role="alert" className="mb-3 text-red-400">
              {shown.review.errors.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <Button
              variant="primary"
              disabled={
                shown.review.errors.length > 0 || shown.review.writes.length === 0
              }
              onClick={() => void approve(shown)}
            >
              Approve
            </Button>
            <Button onClick={() => clear('Rejected. Nothing changed.')}>Reject</Button>
          </div>
        </Card>
      )}

      {data.lastChange && (
        <Card title="Last applied change">
          <p className="mb-1 text-white">{data.lastChange.summary}</p>
          <p className="mb-3 text-sm">
            {new Date(data.lastChange.appliedAt).toLocaleString()}
          </p>
          <Button onClick={() => void undo()}>Undo</Button>
        </Card>
      )}
    </Screen>
  )
}
