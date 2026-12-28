# Architecture

Static and local-first: React, TypeScript, Vite, Tailwind CSS and Workbox, with no server
of our own. Dexie (IndexedDB) and Zod join in Phase 1.

This describes the intended design. Only the app shell, `src/ui`, placeholder screens and
offline support exist so far.

## Folders

| Folder          | Holds                                           | May not import              |
| --------------- | ----------------------------------------------- | --------------------------- |
| `src/domain/`   | Plan engine, progression, PRs, schemas. Pure TS | React, Dexie, other folders |
| `src/data/`     | Exercises, equipment profiles, program presets  |                             |
| `src/storage/`  | Repositories, migrations, export/import         |                             |
| `src/features/` | Screens: today, plan, workout, progress, etc.   |                             |
| `src/ai/`       | Adapters, prompt templates, proposal checks     | Dexie, `storage`            |
| `src/ui/`       | Reusable components and the app shell           |                             |
| `profiles/`     | Sample profile data only (from Phase 1)         |                             |

ESLint enforces the "may not import" column.

## Data

- Features reach data through repository interfaces in `src/storage`, never Dexie
  directly, so sync can be added later.
- Every record has a stable ID and `createdAt` / `updatedAt` timestamps.
- Zod schemas validate anything from outside: imports, AI proposals and stored data
  after migrations.
- Plan changes never rewrite history. Logged sets keep what was actually done.
- Plans use movement slots (such as horizontal push) filled from the active equipment
  profile, in a rotating queue instead of fixed weekdays.
- Real personal data never goes into the repository.

## PWA and hosting

- Workbox precaches the whole build. Updates wait for the user to tap **Update**, so the
  app never reloads in the middle of a workout.
- Hash routing and a relative base path let any static host serve the app, including a
  sub-path, with no 404 on refresh.
- iOS Safari has no vibration and unreliable locked-screen alerts. Timers will be
  computed from timestamps, with a screen wake lock during workouts.
- Browsers may evict site data. Backups matter, and storage should request persistence
  once real data exists.

## AI assistant (planned, Phase 1 onward)

It can add equipment from links, photos or text, adjust plans, suggest exercises and
review progress. Core features never depend on it.

### Propose, validate, approve

1. The app builds a prompt with the minimum personal data the task needs.
2. The model replies with a **proposal**: versioned JSON listing typed operations (for
   example add equipment or swap an exercise in a slot).
3. The app parses it with Zod, then checks it against domain rules: referenced IDs exist,
   equipment is available in the profile, values are in range, history is untouched.
4. The user sees a diff and approves or rejects it.
5. Only the app applies approved operations, through repositories, and records enough to
   undo them.

Model output and fetched web pages are untrusted input. Nothing in them can write data
or skip approval.

### Modes

- **Copy/paste (first):** copy the prompt into any assistant, paste the reply back. No key
  needed.
- **API key (later):** the user's own key, Gemini first, behind a swappable adapter. Links
  are read with the provider's page fetching, since the browser cannot fetch arbitrary
  sites.

API keys stay on the device and are excluded from Git and from exports.

### Limits

- AI-written exercises are marked **unreviewed** until a person checks them and they have
  a demo.
- No diagnosis of pain or injuries.
