# Home Gym

A local-first workout companion that installs as a PWA on phones and desktops and works
offline. No server, no accounts, no third-party fitness APIs.

**Status:** version 0.5. Onboarding, equipment profiles, exercise library with your own
exercises, rotating A/B/C plan, workout logging with timers, form guidance, progress
charts and records, body weight, vegetarian Indian meal planning with recipes and a
store-sorted grocery list, backup with merging, copy/paste AI mode and light and dark
themes work. Animated drawings cover the twelve exercises in the Home plan.

## Setup

Needs Node.js 22.22 or newer (24 recommended, see `.nvmrc`).

```sh
npm install
npm run dev
```

## Scripts

| Script              | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Dev server (no service worker)             |
| `npm run build`     | Typecheck, then production build to `dist` |
| `npm run preview`   | Serve the built app, with offline support  |
| `npm run typecheck` | TypeScript in strict mode                  |
| `npm run lint`      | ESLint and a Prettier check                |
| `npm run format`    | Apply Prettier                             |
| `npm test`          | Vitest                                     |

## Using the app

- On first open, a short setup creates your profile. Change it later in Settings.
- **Equipment:** Settings > Manage equipment. Switch gyms with the badge on Today or the
  buttons on Plan. When a change would alter your plan, the app asks before updating it.
- **Workouts:** Today > **Start workout**. Set weight and reps with − and +, then tap
  **LOG SET**; a rest timer starts. **Swap** changes an exercise, **All exercises** jumps
  around, finishes or discards. Tap a logged set to remove it. You can leave or close the
  app at any point and resume from Today.
- **How to do an exercise:** tap the drawing or **How to** during a workout, or any
  exercise in Library, for setup, steps, common mistakes and muscles worked. Add your
  own with **Add your own exercise**.
- **Progress:** weekly volume, per-exercise trends, workout history, personal records and
  a body weight log.
- **Food:** daily calorie and macro targets and a week of vegetarian Indian meals. Each
  has a short recipe, quick swaps with similar protein, portion control and **Log
  eaten**. **Weekend prep** suggests what to soak, cook and chop ahead. Targets and the
  eggs setting are under **Targets**. Values are estimates, not medical or dietetic
  advice.
- **Groceries:** exact amounts for the week, ticked off as you shop, with oil and spices
  kept apart under **Check pantry first**. Add your shops in Settings > **Local stores**
  to split the list by store, and tap the shop icon on an item to move it. An example
  set (an Indian grocery, Trader Joe's and Safeway) is one tap; rename them to suit you.
- **Sound:** Settings > Workout turns on a chime when rest ends (off by default).
- **Music (computer):** paste a YouTube or YouTube Music playlist link in Settings, then
  use the **Music** button. It needs a connection.
- **Theme:** Settings > Appearance. Dark, Light or System.
- **AI assistant:** Settings > Open assistant. Copy the prompt into any AI, paste the
  JSON reply back, then approve or reject it. The last applied change can be undone.
- **Sample data:** `profiles/example.profile.json` shows the profile format. It holds
  made-up values only.

To start over on a computer, clear the site data in your browser.

## Try offline support

```sh
npm run build
npm run preview
```

Open the printed `localhost` URL and wait for Settings to show **Offline: Ready**. Then
stop the server and reload: the app should still open.

## Install on iPhone

Offline support needs HTTPS. A `http://192.168.x.x` address from your computer shows the
layout but will not work offline, so deploy first.

1. Open the deployed URL in Safari.
2. Share, then **Add to Home Screen**. Do this **before** setting up: data in the Safari
   tab doesn't carry over, and Safari can delete it after a week without a visit.
3. While still online, open the app **from the Home Screen** and wait for Settings to
   show **Offline: Ready**. The installed app keeps its own storage, separate from
   Safari.
4. Turn on airplane mode, close the app, and open it again.

Data stays on each device. To move it between phone and desktop, use Settings >
**Export backup** on one and **Import backup** on the other. **Merge** adds what is new
and keeps the newer copy of anything edited (deletions don't carry over). **Replace
everything** overwrites that device. Do this now and then even with one device, since
browsers can clear site data. Today reminds you after a few new workouts. If the app ever
fails to display, its error screen still offers **Export my data**.

## Deploy to GitHub Pages

`.github/workflows/deploy.yml` runs only when started by hand.

1. Push the repository to GitHub.
2. In **Settings > Pages**, set the source to **GitHub Actions**.
3. In **Actions**, run **Deploy to GitHub Pages**.

A published Pages site is public, and private repositories need a paid GitHub plan to
use Pages. Any static HTTPS host also works: upload `dist`.

## Icons

`public/icon.svg` is the source. The PNG files beside it are exports at 180, 192 and 512
pixels; re-export them if the SVG changes.

## Architecture

See [docs/architecture.md](docs/architecture.md), which includes the AI assistant design.

## License

[MIT](LICENSE)
