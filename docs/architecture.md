# Architecture

Static and local-first: React, TypeScript, Vite, Tailwind CSS, Zod, Dexie (IndexedDB)
and Workbox, with no server of our own.

Built so far: the app shell and offline support, onboarding, equipment profiles, the
exercise library, the plan engine, workout logging with timers, form guidance, progress
charts and records, nutrition and meal planning, backup with merging, copy/paste AI mode
and a desktop music player. API key mode and sync are not built.

## Folders

| Folder          | Holds                                           | May not import              |
| --------------- | ----------------------------------------------- | --------------------------- |
| `src/domain/`   | Plan engine, progression, PRs, schemas. Pure TS | React, Dexie, other folders |
| `src/data/`     | Exercises, equipment presets, templates, meals  |                             |
| `src/storage/`  | Database, repositories, seeding, backup         |                             |
| `src/features/` | Screens: today, plan, workout, food, etc.       |                             |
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
- Plan changes never rewrite history. Logged sets keep what was actually done.
- Real personal data never goes into the repository.

## Workouts

- Starting a workout copies the plan day into a `WorkoutSession`. Swaps, position, rest
  and hold timers, unsaved stepper values and notes live in the session, so a killed app
  resumes where it was. Only one session can be in progress.
- Every change is a pure function in `src/domain/workout.ts`, applied in one database
  transaction. Finished and discarded sessions never change.
- `logSet` takes the weight, reps, time and note from the stored draft, so a tap made
  just before **LOG SET** counts even if the screen hasn't redrawn.
- Each `LoggedSet` belongs to a plan slot, so set numbers stay right after a swap.
- Finishing moves the rotation to the day after the one done. Discarding doesn't.
- A swap changes the session only. Ticking "use it in my plan" also pins it in the plan.
- Timers store `startedAt` and `endsAt`. The screen only redraws them, so locking the
  phone loses no time. iOS web apps can't vibrate or alert when locked.
- The Screen Wake Lock is held on the workout screen and requested again on return.
  Where it isn't available, the workout works the same.
- The app never offers an update on the workout screen.
- Volume is weight × reps (doubled for one side at a time), counting one dumbbell. Band
  sets are left out, since a band's rating isn't the weight moved.
- The progression nudge (`progression.ts`) reads the last workout of that exercise. It is
  only text and never changes the steppers. At the heaviest dumbbell it suggests slower
  reps before anything else.
- The rest chime is a Web Audio tone, off by default. A tap unlocks the audio on iOS,
  and it only plays if the app is open when the timer ends.

## Progress

- Records compare each workout with earlier ones only: heaviest weight, most reps at a
  weight or heavier, best Epley 1RM estimate (sets of up to 15 reps) and longest hold.
  The first time sets the baseline. Bands only count reps at the same band.
- Nothing is stored for records or charts; they are worked out from logged sets.
- Charts are small components in `src/ui/Charts.tsx`, with no charting library.
- Body weight has one entry a day, used for nutrition targets when present. The profile
  form shows the latest weigh-in, and changing it logs one for today.

## Nutrition

- Targets use Mifflin-St Jeor, an activity factor from training days, a small surplus or
  deficit for the goal and 1.6 to 1.8 g protein per kg. The user can override them.
- Meals (`src/data/meals.ts`) are ingredient amounts; `foods.ts` holds approximate values
  per 100 g or piece. Meal totals and the grocery list both come from these.
- All meals are vegetarian. The profile's diet pattern decides eggs and dairy; the
  **Include eggs** toggle overrides eggs without changing the pattern.
- One meal plan per week, keyed by its Monday. A diet change doesn't rewrite a plan until
  the user asks. Food logs copy the macros, so later changes don't rewrite history.
- `mealPrep.ts` suggests swaps by closeness in protein and calories, and builds the
  optional weekend prep for Monday to Wednesday only, since cooked dal and beans keep a
  few days.

## Shopping

- Stores live in `UserProfile.shopping`, set in Settings. The default is none, so nothing
  about a person's town or shops is in the code. `src/data/storePresets.ts` is an example
  the user can apply.
- Each food names the kind of store it suits (`indian`, `specialty`, `supermarket`).
  Store names are free text; the kind decides placement, with fallbacks when a kind is
  missing. Items the user moves are remembered by food ID.
- `grocery.ts` adds up ingredients for the week's portions. Oil, ghee and spices are
  listed to check at home. Ticks are saved on the meal plan, and an item is unticked if
  a change means more of it is needed.

## Backup and merging

- Version 5 files hold everything, including workouts, weigh-ins, meals, targets and
  stores. Versions 1 to 4 still import.
- **Merge** adds records by ID and takes the newer `updatedAt`. Records every device
  creates by itself (profile, preset equipment, plans) prefer an edited copy over an
  untouched one. Between untouched copies, the device that trained (or else logged) most
  recently wins, so a fresh install doesn't replace real data. A workout and its sets move
  together. The A/B/C position follows the device that trained last. Nothing is deleted,
  so deletions don't carry over.

## Keeping data safe

- A display error or a storage failure shows a recovery screen that exports the data and
  offers a waiting update.
- Today reminds the user to back up after a few new workouts (`backupReminder.ts`). The
  last backup time is a device setting.
- In an iPhone or iPad browser tab, setup and Today explain that the app should be added
  to the Home Screen, since Safari can delete a tab's data and the two don't share it.

## Music

- Only YouTube and YouTube Music links, turned into an embed URL built from checked IDs.
  The link is a device setting. The player is shown on large screens while online, loads
  nothing until opened and stays mounted between screens. Closing it stops playback,
  since YouTube requires the player to be visible. While shown, the screens shrink to make
  room for it (to the side on wide screens, below on narrower ones), so it never covers a
  control.

## Plans

- Equipment items provide capabilities (such as `incline_bench` or `band_anchor`);
  exercises require them. That is the only link between gear and exercises, so custom
  equipment works by ticking what it allows.
- The template is a rotating A/B/C queue of movement slots, not fixed weekdays. Each
  slot lists preferred exercises and fallback movements (for example a row when no
  vertical pull is possible).
- Unreviewed (AI) exercises are used only if the user approves them into a slot.
- The beginner template lowers each rep over 3 seconds. When the heaviest dumbbells get
  easy, slow reps further before asking for heavier weights.
- Exercises the user adds are marked reviewed, can be edited, and can be deleted only if
  no plan or workout uses them.
- Each equipment profile keeps its own plan. When an equipment change would alter it,
  the user sees the differences and chooses whether to update. Approved choices are
  pinned and survive regeneration.

## Form guidance

- `src/data/guides.ts` holds setup, steps, mistakes and breathing for every built-in
  exercise. No coach has reviewed this text or the drawings.
- `src/data/demos.ts` holds side-view drawings as data, not artwork. Each has a lifted
  and a lowered pose giving only hip, torso angle, hands and feet on a 240 × 180 canvas.
  `src/domain/pose.ts` works out elbows and knees from fixed limb lengths, and loops the
  reps at the prescribed lowering tempo.
- Hands travel in a straight line, so they can stay planted. Set `swingArms` for curls
  and reaches, `hold` for timed exercises and `labels` to rename the two movements.
- To add a drawing, add an entry keyed by the exercise ID. Tests check that hands and
  feet can reach their positions; check the look by eye at the start, middle and end.
- "Your gear" comes from the active equipment profile, so it names the items owned.
- Exercises without a drawing show a muscle map. Unreviewed ones never get a drawing and
  are labelled; their own cues and mistakes are shown as text.

## Look and feel

- Colors are CSS variables in `src/index.css`. Dark is the default; `[data-theme='light']`
  overrides them with deeper greens so text stays readable. Use the variables (such as
  `text-fg` or `text-danger`), never fixed colors.
- The theme, chime and music link are device settings in `localStorage`, not part of your
  data or backups. A script in `index.html` applies the theme before the first paint. In
  the light theme a dark strip sits behind the iOS status bar, whose clock is white.
- Toasts (`useToast`) confirm actions at the top of the screen and ignore taps, so they
  never cover the workout controls.
- The footer and Settings show the version and commit, which tells you which build a
  device has. Change the credit in `src/ui/brand.ts`.

## PWA and hosting

- Workbox precaches the whole build. Updates wait for the user to tap **Update**, so the
  app never reloads in the middle of a workout.
- Hash routing and a relative base path let any static host serve the app, including a
  sub-path, with no 404 on refresh.
- iOS Safari has no vibration and unreliable locked-screen alerts, so timers are
  computed from timestamps and the screen is kept on during workouts.
- Browsers may evict site data. Backups matter, and the app asks for persistent storage
  after setup.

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
