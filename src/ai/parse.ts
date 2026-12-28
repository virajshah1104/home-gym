import { describeIssues } from '../domain/backup.ts'
import { aiProposalSchema, type AiProposal } from './proposal.ts'

export type ParseResult =
  { ok: true; proposal: AiProposal } | { ok: false; error: string }

/** Accepts a bare object, or one wrapped in chat text or a code fence. */
export function parseProposal(reply: string): ParseResult {
  if (reply.length > 100_000) return { ok: false, error: 'That reply is too long.' }

  const start = reply.indexOf('{')
  const end = reply.lastIndexOf('}')
  let json: unknown
  try {
    if (start < 0 || end < start) throw new Error('No object')
    json = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return {
      ok: false,
      error: 'Couldn’t find valid JSON. Ask the assistant to reply with JSON only.',
    }
  }

  const parsed = aiProposalSchema.safeParse(json)
  return parsed.success
    ? { ok: true, proposal: parsed.data }
    : {
        ok: false,
        error: `The reply doesn’t match the format:\n${describeIssues(parsed.error)}`,
      }
}
