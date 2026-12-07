# getFirstSearchParam and formatSearchParamsQuery

[← All hooks](../README.md)

Read single values from a Next.js page's `searchParams`, and turn them back into a query string for a redirect.

```ts
import { formatSearchParamsQuery, getFirstSearchParam } from "@timonwa/react-hooks/next/server";

getFirstSearchParam(value: string | string[] | undefined): string | undefined
formatSearchParamsQuery(searchParams: SearchParamsRecord): string // "?a=1&a=2", or ""
```

A page's `searchParams` prop gives each key as `string | string[] | undefined`, because a URL can repeat a key (`?tag=a&tag=b`). These helpers are plain functions on the banner-free `/next/server` entry, so Server Components, route handlers and client code can all call them. `SearchParamsRecord` is the type of the awaited `searchParams` object.

## getFirstSearchParam

Returns one value as a string: the value itself, the first value of a repeated key, or `undefined`. That's what the browser's `URLSearchParams.get` returns, so a Server Component reads the URL the same way the client does. The list parsers use it too.

```tsx
export default async function DiscoverPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const category = getFirstSearchParam(params.category); // "music", or undefined
  const status = getFirstSearchParam(params.status) ?? ""; // when the caller wants a string
}
```

## formatSearchParamsQuery

Turns a page's search params back into a query string with its leading `?`, or `""` when there are none, so you can append it straight to a path. It keeps the URL exactly: every value of a repeated key in order, and empty values (`?q=`). Use it when a redirect has to carry the current URL's params along, such as sending a signed-out visitor to sign in and back.

```tsx
export default async function AccountPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  if (!(await getSession())) redirect(`/sign-in${formatSearchParamsQuery(await searchParams)}`);
}
```
