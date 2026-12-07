---
"@timonwa/react-hooks": minor
---

Add two helpers for a Next.js page's `searchParams` to `@timonwa/react-hooks/next/server`:

- `getFirstSearchParam(value)` reads one value as a string, taking the first of a repeated key, as the browser does.
- `formatSearchParamsQuery(searchParams)` turns the params back into a query string, for a redirect that keeps them.

The `SearchParamsRecord` type is exported with them.

See the [getFirstSearchParam and formatSearchParamsQuery docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/search-params.md).
