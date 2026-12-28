# Home Gym

Offline-first workout PWA. Details in [docs/architecture.md](../docs/architecture.md).

## Stack

React, TypeScript (strict), Vite, Tailwind CSS, `vite-plugin-pwa` (Workbox), React Router
with hash routing, Dexie and Zod. Stay on TypeScript 6.0 until `typescript-eslint`
supports newer versions.

## Folder boundaries

- `src/domain/`: pure TypeScript. No React, Dexie or imports from other `src` folders.
- `src/data/`: exercises, equipment profiles, program templates.
- `src/storage/`: the only place that touches IndexedDB. Repositories, migrations,
  export/import. Add a new Dexie `version()` for schema changes; never edit a released
  one.
- `src/features/`: screens and their logic. `src/ui/`: reusable components.
- `src/ai/`: adapters, prompts, proposal checks. No storage access.

## Rules

- **Local-first:** no own server, no third-party exercise APIs. Core features work
  offline and never depend on AI.
- **AI proposes, the app validates, the user approves or rejects, with undo.** Never
  write model output directly to data.
- Records have stable IDs and timestamps. Plan changes leave history unchanged.
- No personal data or API keys in the repository. `profiles/` holds sample data only.
- Mobile first and one-handed. Respect iOS safe areas. Theme colors are in
  `src/index.css`.
- Ask before publishing, deploying or pushing.

## Verify

All must pass before a change is done:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```
