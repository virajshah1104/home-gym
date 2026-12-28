# Architecture

Static and local-first: React, TypeScript, Vite, Tailwind CSS, Zod, Dexie (IndexedDB)
and Workbox, with no server of our own.

Built so far (Phases 0 and 1): the app shell and offline support, onboarding, equipment
profiles, the exercise library, the plan engine, JSON backup and copy/paste AI mode.
Workout logging, charts and API key mode are not built yet.

## Folders

| Folder          | Holds                                           | May not import              |
| --------------- | ----------------------------------------------- | --------------------------- |
| `src/domain/`   | Plan engine, progression, PRs, schemas. Pure TS | React, Dexie, other folders |
| `src/data/`     | Exercises, equipment presets, program templates |                             |
| `src/storage/`  | Database, repositories, seeding, backup         |                             |
| `src/features/` | Screens: today, plan, workout, progress, etc.   |                             |
| `src/ai/`       | Proposal schema, prompt, proposal review        | Dexie, `storage`            |
| `src/ui/`       | Reusable components and the app shell           |                             |
| `src/testing/`  | Test fixtures built from the seed data          |                             |
| `profiles/`     | Sample profile data only                        |                             |

ESLint enforces the "may not import" column (tests may combine layers).

## Data

- Features reach data through the `Store` interface in `src/storage`, never Dexie
  directly, so sync can be added later. `watch()` pushes fresh data after every write.
- Every record has a stable ID and `createdAt` / `updatedAt` timestamps.
- Zod schemas validate every write, imports and AI proposals. Unknown fields are
  rejected.
- The database is seeded once with the Home and Public Gym presets, so removed items
  stay removed. Built-in exercises are added or updated on each start.
- Schema changes need a new Dexie `version()`; bump the backup `version` if the file
  format changes, and keep importing older ones.
- Plan changes never rewrite history. Logged sets (Phase 2) keep what was actually done.
- Real personal data never goes into the repository.

## Plans

- Equipment items provide capabilities (such as `incline_bench` or `band_anchor`);
  exercises require them. That is the only link between gear and exercises, so custom
  equipment works by ticking what it allows.
- The template is a rotating A/B/C queue of movement slots, not fixed weekdays. Each
  slot lists preferred exercises and fallback movements (for example a row when no
  vertical pull is possible).
- Unreviewed (AI) exercises are used only if the user approves them into a slot.
- The beginner template lowers each rep over 3 seconds. When the heaviest dumbbells get
  easy, Phase 2 progression should slow reps further before asking for heavier weights.
- Each equipment profile keeps its own plan. When an equipment change would alter it,
  the user sees the differences and chooses whether to update. Approved choices are
  pinned and survive regeneration.

## PWA and hosting

- Workbox precaches the whole build. Updates wait for the user to tap **Update**, so the
  app never reloads in the middle of a workout.
- Hash routing and a relative base path let any static host serve the app, including a
  sub-path, with no 404 on refresh.
- iOS Safari has no vibration and unreliable locked-screen alerts. Timers will be
  computed from timestamps, with a screen wake lock during workouts.
- Browsers may evict site data. Backups matter, and storage should request persistence
  once real data exists.

## AI assistant

It can add equipment from links, photos or text, adjust plans, suggest exercises and
(later) review progress. Core features never depend on it.

### Propose, validate, approve

1. `src/ai/prompt.ts` builds a prompt with only the goal, experience level, active
   equipment, current plan and exercise IDs, plus the JSON Schema of a proposal.
2. The model replies with a **proposal**: versioned JSON with typed operations
   (`add_equipment`, `update_equipment`, `add_exercise`, `set_plan_slot`). There is no
   delete operation.
3. `parse.ts` validates it with a strict schema. `review.ts` checks it against the data:
   IDs exist in the active profile, the movement fits the slot and the equipment allows
   it.
4. The user sees a diff and approves or rejects it.
5. Only the app applies the writes, in one transaction that refuses if a record changed
   since the preview. The last change can be undone, unless it was edited afterwards.

Model output and fetched web pages are untrusted input. Nothing in them can write data
or skip approval.

### Modes

- **Copy/paste (built):** copy the prompt into any assistant, paste the reply back. No
  key needed.
- **API key (later):** the user's own key, Gemini first, behind a swappable adapter. Links
  are read with the provider's page fetching, since the browser cannot fetch arbitrary
  sites.

API keys stay on the device and are excluded from Git and from exports.

### Limits

- AI-written exercises are marked **unreviewed** until a person checks them and they have
  a demo.
- No diagnosis of pain or injuries.
