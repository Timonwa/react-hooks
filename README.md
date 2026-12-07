# @timonwa/react-hooks

Typed React hooks for theming, overlays, scrolling, timing, files and browser state, plus Next.js URL state.

[![npm](https://img.shields.io/npm/v/@timonwa/react-hooks)](https://www.npmjs.com/package/@timonwa/react-hooks)
[![CI](https://github.com/Timonwa/react-hooks/actions/workflows/ci.yml/badge.svg)](https://github.com/Timonwa/react-hooks/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/npm/l/@timonwa/react-hooks)](LICENSE)

These are the hooks I reuse across my own projects, collected in one place. I built them for my apps first and publish them openly; you're welcome to use them.

## Requirements

- React 18 or 19.
- For the `/next` entry only: Next.js 15.1 or later, with the App Router. `next` is an optional peer dependency, so projects that don't use that entry don't need it.

## Quickstart

Install the package:

```bash
npm install @timonwa/react-hooks
# or: pnpm add @timonwa/react-hooks · yarn add @timonwa/react-hooks
```

Then use a hook in a client component. This search box calls `onSearch` once typing has stopped for 300 ms, not on every keystroke:

```tsx
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@timonwa/react-hooks";

export function Search({ onSearch }: { onSearch: (query: string) => void }) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    onSearch(debouncedQuery);
  }, [debouncedQuery, onSearch]);

  return (
    <input
      type="search"
      aria-label="Search"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
    />
  );
}
```

## Hooks

Every hook has its own page in [`docs/`](docs/), which lists them by group with a line on what each one does. A hook's page covers its signature, options and defaults, behaviour, accessibility notes and examples. The pages also ship inside the npm package, so you or a coding agent can read them in `node_modules/@timonwa/react-hooks/docs/`.

## Entries

The package has three entries, so a project that doesn't use Next.js never loads it:

| Import from | What it has |
| --- | --- |
| `@timonwa/react-hooks` | Every hook except the Next.js ones. Nothing here assumes Next.js, a router, a CSS library or a state library. |
| `@timonwa/react-hooks/next` | The Next.js App Router hooks: list state and table controls in the URL, URL-driven panels, and the error-page helper. |
| `@timonwa/react-hooks/next/server` | Plain functions for Server Components: the list-param parsers and query builders, and `searchParams` helpers. |

Each entry ships ESM and CJS with type declarations.

## SSR and server components

The main entry and `/next` carry a `"use client"` banner, so you can use their hooks in any client component without extra setup. Calling one in a Server Component fails with the framework's client-boundary error rather than a hooks crash. `/next/server` has no banner, so Server Components can call it.

Hooks that read browser state return a fixed value on the server, so hydration never mismatches. The real value applies right after mount. On the server:

- `false`: `useMediaQuery`, `usePrefersReducedMotion`, `useCanShareNatively`, `useInView`
- `null`: `useCookieConsent`, `useActiveSection`
- The default theme: `useTheme`
- Your fallback value: `useStoredState`

## Support

Ask questions and report bugs in [GitHub issues](https://github.com/Timonwa/react-hooks/issues).

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the rules for adding a hook.

## License

[MIT](LICENSE)
