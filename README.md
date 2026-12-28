# Home Gym

A local-first workout companion that installs as a PWA on phones and desktops and works
offline. No server, no accounts, no third-party fitness APIs.

**Status:** Phase 0 (app shell, navigation, theme, offline support). The screens are
placeholders.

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
2. Share, then **Add to Home Screen**.
3. While still online, open the app **from the Home Screen** and wait for Settings to
   show **Offline: Ready**. The installed app keeps its own storage, separate from
   Safari.
4. Turn on airplane mode, close the app, and open it again.

Data stays on each device. Moving it between phone and desktop will use export/import
(Phase 2).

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
