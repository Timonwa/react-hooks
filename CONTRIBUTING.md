# Contributing

Bug reports, fixes, and new hooks are all welcome. For anything bigger than a small fix, open an issue first so we can agree on the shape before you write it.

## Setup

You need Node 20+ and pnpm (run `corepack enable` to get the version the repo pins). Then install and run the full quality gate:

```bash
pnpm install
pnpm verify   # typecheck, lint, test, build, publint, attw — the same gate CI runs
```

## What gets accepted

- **Hooks that recur across projects.** This package is my own toolkit first: a hook earns a place by being repeated across apps, not by being novel. Nothing tied to one product, and no heavy library every consumer would then carry.
- **The main entry stays framework-free.** Nothing under `src/` outside `src/next/` imports `next/*`. Next.js App Router hooks go in `src/next/`, published as `@timonwa/react-hooks/next`; pure helpers a Server Component must call go through `src/next/server.ts` (`/next/server`), which ships without the `"use client"` banner.
- **Nothing hard-coded.** Storage keys, category names, thresholds, and callbacks are parameters with sensible defaults — a hook must be usable without knowing anything about the app it was extracted from.
- **Client hooks only.** This package is client-side by design; everything ships behind a `"use client"` banner.

## Adding a hook

- **One file per hook**, kebab-cased after it, inside the group folder it belongs to (`theming/`, `overlays/`, `timing/`, `viewport/`, `forms/`, `files/`, `browser/`, `next/`) — `src/timing/use-debounced-value.ts` — with its test file beside it (`use-debounced-value.test.ts`). Start the file with a `"use client"` directive and a JSDoc block; the JSDoc is what editors show, so keep it agreeing with the hook's page in `docs/`.
- **SSR-safe.** Guard every browser API for being absent so a server render degrades (deterministic snapshot) instead of throwing.
- **Export it explicitly** from its group's `index.ts` barrel, one line per file, alphabetical — `src/index.ts` only re-exports the folder barrels.
- **Document it in the same change.** Give it a page at `docs/<group>/<hook-file-name>.md` — `docs/timing/use-debounced-value.md` — with the signature, options and their defaults, behaviour, accessibility notes and an example, opening with `[← All hooks](../README.md)`. Then add a row to its group's table in `docs/README.md`, alphabetical within the group, linking to that page. `docs/README.md` is the index and the pages hold the detail; the main `README.md` only links to `docs/`. The pages ship in the npm package, so keep their links relative.
- **Tests go through the root barrel** (`import { … } from "../index.js"`; for `next/`, its own `./index.js` or `./server.js`, with `next/navigation` mocked) and cover the edges, not the happy path alone — the unmount, the disabled state, the absent browser API. Fakes shared across groups live in `src/_test-helpers.tsx`, which no barrel exports.

## Submitting a change

1. Fork the repo and create a branch from `main`.
2. Make your change and run `pnpm verify` — a green run locally means a green PR.
3. Add a changeset for anything that affects the published package:

   ```bash
   pnpm changeset
   ```

   Pick the bump — patch for a fix, minor for a new hook or option, major for a breaking change — and describe it in a sentence a consumer would understand.

4. Open a pull request against `main` describing what changed and why.

## What happens after your PR merges

Your changeset joins a "Version Packages" PR that changesets keeps open on `main`; when that PR merges, every pending change publishes to npm in one release. So your change ships with the next version merge rather than the moment your PR lands — and none of it needs credentials or npm access from you.
