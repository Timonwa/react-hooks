# Contributing

Bug reports, fixes and new hooks are all welcome. For anything bigger than a small fix, open an issue first, so the shape is agreed before you write the code.

## Set up

You need Node and pnpm:

- **Node:** the version in `.nvmrc` (26). The development tools need Node 24.11 or later, and `pnpm install` fails on an older one, because `pnpm-workspace.yaml` sets `engineStrict`. The published package itself still supports Node 20 and later.
- **pnpm:** version 11, the major the repo pins in `packageManager`. Install it with `npm install -g pnpm@11`.

Install the dependencies:

```bash
pnpm install
```

Then run the full check, the same one CI runs:

```bash
pnpm verify
```

## Scripts

These are the commands you'll use while working:

| Command              | What it does                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm test`          | Runs the tests once, in jsdom. `pnpm test:watch` reruns them on change.                           |
| `pnpm typecheck`     | Type-checks the source with `tsc --noEmit`.                                                       |
| `pnpm lint`          | Checks formatting and lint rules for code and JSON with Biome. `pnpm lint:fix` applies the fixes. |
| `pnpm format:md`     | Formats every Markdown file with Prettier. `pnpm format:md:check` only checks.                    |
| `pnpm build`         | Builds the three entries into `dist/` with tsdown.                                                |
| `pnpm check:publish` | Checks the package manifest with publint.                                                         |
| `pnpm check:exports` | Checks every entry resolves for `import` and `require`, with attw.                                |
| `pnpm verify`        | Runs typecheck, lint, test, build, check:publish and check:exports in order.                      |
| `pnpm changeset`     | Records a release note for your change.                                                           |

The pre-commit hook runs Biome on staged `.ts`, `.tsx` and `.json` files, and Prettier on staged `.md` files. It doesn't run the tests, so run `pnpm verify` before you push.

The tests run in a random order, which exposes a test that only passes because an earlier one left state behind. Each run prints its seed. To repeat a failing order, pass that seed:

```bash
pnpm vitest run --sequence.seed=1796662107928
```

## What gets accepted

- **Hooks for common React and browser problems.** A hook solves a problem many apps share, such as theming, overlays, focus, scrolling, timing or URL state, and stays generic. Nothing tied to one product, and no heavy dependency every user of the package would then carry.
- **A framework-free main entry.** Nothing under `src/` outside `src/next/` imports `next` or `next/*`. Next.js App Router hooks go in `src/next/` and ship as `@timonwa/react-hooks/next`.
- **Client hooks, server-safe helpers.** The main entry and `/next` ship with a `"use client"` banner. A plain function a Server Component must call goes in `src/next/server.ts`, which ships as `/next/server` without the banner.
- **Nothing hard-coded.** Storage keys, labels, thresholds, timings and callbacks are options with defaults. A hook must work without knowing anything about the app it came from.

## Add a hook

1. Create one file per hook, named after it in kebab case, in the group folder it belongs to: `theming/`, `overlays/`, `timing/`, `viewport/`, `forms/`, `files/`, `browser/` or `next/`. For example, `useDebouncedValue` lives in `src/timing/use-debounced-value.ts`.
2. Start the file with the `"use client"` directive, and put a JSDoc block on the exported hook. Editors show the JSDoc, so keep it in step with the hook's docs page. A module of plain functions, such as `src/next/list-params.ts`, has no directive.
3. Guard every browser API for being absent, so a server render returns a fixed value instead of throwing.
4. Take options as one object with defaults, and export its type as `Use…Options`. Return several values as an object, typed and exported as `Use…Result`.
5. Export the hook and its types from its group's `index.ts`, one line per file, in alphabetical order. `src/index.ts` only re-exports the group barrels.
6. Write the tests beside it, as `use-debounced-value.test.ts`. The [tests section](#write-the-tests) says how.
7. Add its docs page and its row in the index, as [Document it](#document-it) describes.

### Name things

- A hook is `use` plus what it handles: `useInView`, not `useObserver`.
- A boolean starts with `is`, `has`, `can` or `should`: `isOpen`, `hasNext`, `shouldFocus`. The options `enabled`, `open`, `once` and `multiple` are deliberate exceptions, because the platform and common libraries already use them: `<dialog open>`, `<select multiple>`, `addEventListener`'s `once`.
- A callback starts with `on`: `onDismiss`. A plain helper starts with a verb: `getFilterValues`.

### Write the tests

- Import from the group's barrel, `../index.js`, or `./index.js` and `./server.js` inside `src/next/`.
- Call `cleanup` in `afterEach`. Vitest globals are off, so Testing Library doesn't unmount between tests on its own.
- Cover the edges, not only the main path: the unmount, the disabled state, a missing browser API.
- Use the shared fakes in `src/_test-helpers.tsx`: `stubStorage`, `mockMatchMedia` and `stubImmediateRaf`. No barrel exports that file.

For `src/next/`, mock `next/navigation` with the stand-in in `src/next/_test-navigation.ts`, which drives jsdom's real history:

```ts
vi.mock(
  "next/navigation",
  async () => (await import("./_test-navigation.js")).navigationMock,
);
```

### Document it

- Give the hook a page at `docs/<group>/<file-name>.md`, such as `docs/timing/use-debounced-value.md`.
- Open the page with `[← All hooks](../README.md)` and a one-line description. Then give the signature, options and defaults, behavior, an **Accessibility** part for the wiring the caller still owns, and an example.
- Add a row to its group's table in `docs/README.md`, in alphabetical order, linking to the page. The main `README.md` only links to `docs/`.
- Keep links relative. The pages ship in the npm package and are read from `node_modules`.
- Typecheck any example longer than a few lines against the real types.

## Submit a change

1. Fork the repository, or branch if you have write access. Name the branch `type/short-description`, such as `feat/use-timeout` or `fix/countdown-drift`.
2. Write commit messages as Conventional Commits: `type(scope): subject`. Use `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci` or `chore`, with the scope `next` for changes in `src/next/`.
3. Run `pnpm verify`.
4. Add a changeset for any change a consumer will notice, with `pnpm changeset`. The [changesets section](#write-a-changeset) says how.
5. Open a pull request against `main` that says what changed and why.

CI runs two checks on a pull request:

- `verify`: the same steps as `pnpm verify`. The `main` ruleset requires it to pass on a branch that's up to date with `main`. When `main` moves, update your branch and let `verify` run again.
- `changeset`: fails when the pull request changes published source in `src/` without a changeset. Tests and test helpers don't count. To fix it, run `pnpm changeset` on the branch and commit the file.

### Write a changeset

- Pick the bump: patch for a fix, minor for a new hook or option, major for a breaking change.
- Write one changeset per hook or group of helpers, from the user's side: what they can now do, or what behaves differently.
- Say what the user must do for a behavior change, a rename or a removal.
- Link the docs page by its full GitHub URL, such as `https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-timeout.md`.
- A change consumers won't notice, such as a refactor or a test, needs no changeset.

## After your pull request merges

Your changeset waits for the next release. Merging pull requests with changesets makes the Release workflow open a "chore(release): version packages" pull request, which collects every pending change. The workflow runs `verify` on that pull request too, and when I merge it, publishes to npm. None of it needs credentials or npm access from you.

Pull requests are merged with a merge commit. A pull request that should land as one tidy commit can be squashed instead; rebase merging isn't used.
