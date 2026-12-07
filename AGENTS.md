# AGENTS.md — @timonwa/react-hooks

An npm package of typed React hooks for theming, overlays, focus, scrolling, timing, files and browser state, with a separate Next.js App Router entry for list state, table controls and panels kept in the URL.

Before changing a hook, read its page in [`docs/`](docs/README.md) and the rules for adding one in [CONTRIBUTING.md](CONTRIBUTING.md). For anything in `src/next/`, read the Next.js docs in `node_modules/next/dist/docs/`, which match the installed version, before assuming how Next.js behaves.

## Commands

Install with the Node version in `.nvmrc` (26). The dev tools need Node 24.11 or later, and `engineStrict` in `pnpm-workspace.yaml` fails the install on an older one:

```bash
pnpm install          # fails on a Node older than 24.11 (engineStrict)
pnpm test             # vitest in jsdom, in random order; pnpm test:watch while working
pnpm typecheck        # tsc --noEmit
pnpm lint             # Biome format and lint for code and JSON; pnpm lint:fix applies fixes
pnpm format:md        # Prettier for Markdown; pnpm format:md:check only checks
pnpm build            # tsdown: the main entry, /next and /next/server into dist/
pnpm check:publish    # publint: the package manifest is valid
pnpm check:exports    # attw: every entry resolves for import and require
pnpm verify           # typecheck, lint, test, build, check:publish, check:exports; CI runs the same
pnpm changeset        # record a release note for a change consumers will notice
```

- Run `pnpm verify` before committing. The pre-commit hook only runs Biome on staged `.ts`, `.tsx` and `.json` files and Prettier on staged `.md` files.
- Tests run shuffled, and each run prints its seed. Repeat a failing order with `pnpm vitest run --sequence.seed=<seed>`.
- The published package supports Node 24 and later (`engines` in `package.json`), and CI tests it on Node 24 as well as 26; only the dev toolchain needs Node 24.11 or later.

## Structure

The source is one folder per group, plus the Next.js code:

```txt
src/
  index.ts           main entry: re-exports the group barrels, nothing else
  browser/ files/ forms/ overlays/ theming/ timing/ viewport/
                     one folder per group, one file per hook, its test beside it
  next/              Next.js App Router code only
    index.ts         → @timonwa/react-hooks/next, built with a "use client" banner
    server.ts        → @timonwa/react-hooks/next/server, built without one
    _test-navigation.ts  the next/navigation stand-in for tests; never exported
  _test-helpers.tsx  shared test fakes; never exported
docs/                one page per hook, indexed by docs/README.md; published in the package
.changeset/          release notes, one file per hook or helper group
```

- Nothing outside `src/next/` imports `next` or `next/*`; the main entry works in any React app.
- A function a Server Component must call is exported from `src/next/server.ts`. A hook is exported from `src/next/index.ts`, never from `server.ts`.
- tsdown runs its two builds in parallel, and each cleans only its own files through the `clean` globs in `tsdown.config.ts`. A new entry needs its own glob, an `exports` block in `package.json`, and a passing `pnpm check:exports`.

## Conventions

### Scope

- A hook solves a problem that keeps coming up in real apps and stays generic: storage keys, labels, timings and callbacks are options with defaults, never values from one product.
- Check a new hook against the platform and the WAI-ARIA pattern it serves, and close the gaps before adding it.
- Compare it with the established libraries too: Radix, React Aria, TanStack, usehooks-ts and react-intersection-observer.

### Code

- React 18 and 19 are both supported: no React-19-only APIs such as `useEffectEvent` or `use()`. Keep the latest callback in a ref updated by an effect instead.
- A hook's file starts with the `"use client"` directive and has a JSDoc block on the exported hook. A module of plain functions has no directive.
- Guard every browser API for being absent, on the server and in jsdom: `window`, `document`, `matchMedia` (a missing one reads as `false`), `IntersectionObserver`, storage.
- Escape goes through `src/overlays/escape-stack.ts`, so only the topmost open layer closes. Don't add another `keydown` listener for Escape on `document`.
- The cursor and paged list hooks share `src/next/use-list-url.ts`. Change URL behavior there so both stay in step.

### Naming

- Files and folders are kebab-case. A hook's file is named after the hook (`use-click-outside.ts` for `useClickOutside`). Any other module is named after what it holds (`src/next/list-params.ts`), with no type suffix. Its test sits beside it as `<file>.test.ts`.
- Hooks are `use` plus what they handle (`useInView`, not `useObserver`). Callbacks start with `on` (`onDismiss`). Helpers start with a verb (`getFilterValues`, `formatSearchParamsQuery`).
- Booleans start with `is`, `has`, `can` or `should` (`isOpen`, `hasNext`, `shouldFocus`). The options `enabled`, `open`, `once` and `multiple` are deliberate exceptions, kept because the platform and common libraries use those names.
- Options are one object with defaults, destructured in the signature, and exported as a named `Use…Options` type. Several return values come back as an object, exported as a named `Use…Result` type. Only a `useState`-like hook returns a tuple (`useStoredState`).

### Tests

- Import from the barrel: `../index.js`, or `./index.js` and `./server.js` inside `src/next/`.
- Call `cleanup` in `afterEach`. Vitest globals are off, so Testing Library doesn't unmount between tests, and leaked listeners break later ones.
- Use `stubStorage` (Node's own `localStorage` shadows jsdom's), `mockMatchMedia` and `stubImmediateRaf` from `src/_test-helpers.tsx`.
- In `src/next/`, mock `next/navigation` with `vi.mock("next/navigation", async () => (await import("./_test-navigation.js")).navigationMock)`. The stand-in drives jsdom's real history, so push, replace and Back behave as in a browser. Don't hold navigation state in `vi.hoisted`.
- Don't rely on test order: the suite runs shuffled.

### Docs

- Every hook or helper has `docs/<group>/<name>.md`: `[← All hooks](../README.md)`, a one-line description, the signature, its behavior, an **Accessibility** part for the wiring the caller still owns, and an example. Its row goes in `docs/README.md`; `README.md` only links to `docs/`.
- Links stay relative, because the pages are published in the package and read from `node_modules`.
- Write to the reader as "you", in the present tense, with instructions as imperatives. Keep sentences under 25 words, use sentence-case headings, and leave out "simply", "just" and "easy".
- Put a sentence before every code block saying what it shows.
- Give every example its imports and typed props, and make it accessible: labeled controls, focus that never drops to `<body>`.
- Typecheck any example longer than a few lines against the real types, in a temporary file outside the repo.
- Never hard-wrap Markdown: one physical line per paragraph or list item.

### Release notes

- Write one changeset per hook or helper group, from the user's side: what they can now do, or what behaves differently.
- Spell out every behavior change, rename and removal with what the user must do, and link the docs page by its full GitHub URL (`https://github.com/Timonwa/react-hooks/blob/main/docs/...`).
- A new hook or option is a minor release. A change consumers won't notice, such as a refactor or a test, needs no changeset.

## Language

- US spelling everywhere: code, comments, docs and changesets ("behavior", "color", "initialize"), matching the web APIs the code uses (`ScrollBehavior`, `color-scheme`).
- "Entry" means one of the three published entry points: the main entry, `/next` and `/next/server`. "Hook" is a `use*` function; "helper" is a plain function.
- "Modal overlay" is a dialog, drawer or sheet that blocks the page; "popup" is a menu, popover or tooltip that doesn't.

## Recorded choices

- `CHANGELOG.md` uses the changesets format from `@changesets/changelog-github`: headings by bump size ("Minor Changes", "Patch Changes"), no release dates, and each entry linked to its pull request and commit. Don't convert it to Keep a Changelog categories.

## Workflow

- Branch from `main` as `type/short-description` (`feat/`, `fix/`, `docs/`) and open a pull request. A ruleset on `main` requires a pull request, a passing `verify` check on a branch that's up to date with `main`, and blocks force-pushes.
- Commit messages follow Conventional Commits: `type(scope): subject`, with types `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci` or `chore`, and the scope `next` for changes in `src/next/`. The subject is lowercase and imperative ("add", not "added") with no full stop. Add up to three body lines when the subject can't say why, and keep every line under 100 characters.
- Commit a hook with its tests and docs page together, so each commit builds and can be reverted on its own.
- Pull requests are merged with a merge commit by default. Squash one when it should land as a single tidy commit. Rebase merging isn't used.

A pull request needs:

- `pnpm verify` passing.
- A changeset for any change consumers will notice.
- For a new hook or helper, its docs page and its row in `docs/README.md`.
- Tests that cover the edges (unmount, the disabled state, a missing browser API), not only the main path.

Every check runs before a merge, never after. CI runs two checks on a pull request: `verify`, the same steps as `pnpm verify`, which the `main` ruleset requires; and `changeset`, a reminder that fails when published source in `src/` changes without a changeset. To add a forgotten changeset, run `pnpm changeset` on the branch and commit the file.

### Releases (maintainers)

- Merging a pull request with changesets makes the Release workflow open a "chore(release): version packages" pull request.
- GitHub starts no workflow from a pull request a workflow's own token opened, so the Release workflow dispatches CI on it. The maintainer merges it once `verify` passes.
- On merge, the Release workflow publishes to npm through Trusted Publishing, with provenance. It restores no cache and persists no git credential.
- A version number can never be reused.

## Never

- Import `next/*` outside `src/next/`, or export a hook from `src/next/server.ts`.
- Commit to `main`, force-push, or skip hooks with `--no-verify`.
- Publish with `npm publish` by hand; releases go only through the Release workflow.
- Merge with a repository admin's bypass, or change the repository's settings or rulesets.

## Troubleshooting

- `localStorage` is undefined in a test → use `stubStorage()`; Node's experimental global shadows jsdom's.
- A test fails only sometimes → rerun with the seed the failing run printed: `pnpm vitest run --sequence.seed=<seed>`.
- `pnpm install` fails with an engine error → switch to the Node version in `.nvmrc`.
- The version pull request shows `verify` pending → check that the Release workflow's dispatch step ran, and report it if it didn't.
- A security advisory in a transitive dev dependency that GitHub can't fix on its own → `pnpm update --depth Infinity <package>`. If the advisory stays, report it in the pull request rather than working around it.
