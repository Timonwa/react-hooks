# @timonwa/react-hooks

Typed React hooks for theming, overlays, scrolling, timing, files and browser state, plus Next.js URL state.

[![npm](https://img.shields.io/npm/v/@timonwa/react-hooks)](https://www.npmjs.com/package/@timonwa/react-hooks)
[![License: MIT](https://img.shields.io/npm/l/@timonwa/react-hooks)](LICENSE)

These are the hooks I reuse across my own projects, collected in one place. I built them for my apps first and publish them openly; you're welcome to use them.

## Requirements

- Node 24 or later.
- React 18 or 19.
- For the `/next` and `/next/server` entries only: Next.js 15.1 or later, with the App Router. `next` is an optional peer dependency, so a project that doesn't use those entries doesn't need it.

## Quickstart

Install the package:

```bash
npm install @timonwa/react-hooks
```

With pnpm, run `pnpm add @timonwa/react-hooks`; with Yarn, `yarn add @timonwa/react-hooks`.

Then use a hook in a Client Component. This search box filters a list of cities once typing has paused for 300 ms, not on every keystroke:

```tsx
"use client";
import { useDebouncedValue } from "@timonwa/react-hooks";
import { useState } from "react";

export function CitySearch({ cities }: { cities: string[] }) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300).trim().toLowerCase();
  const matches = cities.filter((city) => city.toLowerCase().includes(debouncedQuery));

  return (
    <div>
      <label>
        Search cities
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{matches.length === 1 ? "1 city" : `${matches.length} cities`}</p>
      <ul>
        {matches.map((city) => (
          <li key={city}>{city}</li>
        ))}
      </ul>
    </div>
  );
}
```

## Hooks

The [hooks index](docs/README.md) lists every hook and helper by group, with a line on what each one does. Each has its own page with its signature, options and defaults, behavior, accessibility notes and an example. The pages also ship inside the npm package, so you or a coding agent can read them in `node_modules/@timonwa/react-hooks/docs/`.

## Entries

The package has three entries, so a project that doesn't use Next.js never loads it:

| Import from                        | What it has                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `@timonwa/react-hooks`             | Every hook except the Next.js ones. Nothing here assumes Next.js, a router, a CSS library or a state library.                  |
| `@timonwa/react-hooks/next`        | The Next.js App Router hooks: list state and table controls in the URL, panels opened from the URL, and the error-page helper. |
| `@timonwa/react-hooks/next/server` | Plain functions for Server Components: the list parsers, query builders and list helpers, and the `searchParams` helpers.      |

Each entry ships ESM and CJS with type declarations.

## Server rendering and Server Components

The main entry and `/next` carry a `"use client"` banner, so you can use their hooks in any Client Component without extra setup. Calling one in a Server Component fails with the framework's client-boundary error rather than a hooks crash. `/next/server` has no banner, so Server Components can call it.

Hooks that read browser state return a fixed value on the server and while hydrating, so hydration never mismatches. The real value applies right after. On the server:

- `false`: `useMediaQuery`, `usePrefersReducedMotion`, `useCanShareNatively` and `useIsClient`.
- `{ isInView: false, hasScrolledPast: false }`: `useInView`.
- `null`: `useActiveSection`.
- `null` for every category: `useCookieConsent`.
- The `defaultTheme`: `useTheme`'s `theme`. Its `resolvedTheme` is that theme, or `"light"` when the default is `"system"`.
- Your fallback, with `isLoaded` false: `useStoredState`.

## Support

Ask questions and report bugs in [GitHub issues](https://github.com/Timonwa/react-hooks/issues).

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the rules for adding a hook.

## License

[MIT](LICENSE)
