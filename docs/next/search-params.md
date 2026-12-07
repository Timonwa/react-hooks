# getFirstSearchParam and formatSearchParamsQuery

[← All hooks](../README.md)

Read one value from a Next.js page's `searchParams`, and turn the params back into a query string for a redirect.

A page's `searchParams` prop gives each key as `string | string[] | undefined`, because a URL can repeat a key (`?tag=a&tag=b`). These helpers are plain functions on `@timonwa/react-hooks/next/server`, which has no `"use client"` banner. Server Components, route handlers and client code can all call them.

The examples import from `@/lib/…` modules, which stand for your app's own code.

## Signature

Both functions take values from the awaited `searchParams` prop, typed `SearchParamsRecord`:

```ts
function getFirstSearchParam(value: string | string[] | undefined): string | undefined;
function formatSearchParamsQuery(searchParams: SearchParamsRecord): string;

type SearchParamsRecord = Record<string, string | string[] | undefined>;
```

## getFirstSearchParam

Returns one value as a string: the value itself, the first value of a repeated key, or `undefined` when the key is missing. A repeated key gives its first value, as the browser's `URLSearchParams.get` does, so the server reads the URL the way the client does. A missing key gives `undefined`, where `URLSearchParams.get` gives `null`. The [list parsers](list-params.md#server-helpers) use it too.

This page reads a category, falling back to a default when the URL has none:

```tsx
// app/discover/page.tsx
import {
  getFirstSearchParam,
  type SearchParamsRecord,
} from "@timonwa/react-hooks/next/server";

type DiscoverPageProps = { searchParams: Promise<SearchParamsRecord> };

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const params = await searchParams;
  const category = getFirstSearchParam(params.category) ?? "everything";

  return <h1>Discover {category}</h1>;
}
```

## formatSearchParamsQuery

Turns a page's search params back into a query string with its leading `?`, ready to append to a path. It returns `""` when there are none. It keeps the URL as it was: every value of a repeated key, in order, and empty values (`?q=`).

Use it for a redirect that has to carry the current params along, such as a page that moved:

```tsx
// app/events/archive/page.tsx
import {
  formatSearchParamsQuery,
  type SearchParamsRecord,
} from "@timonwa/react-hooks/next/server";
import { redirect } from "next/navigation";

type ArchivePageProps = { searchParams: Promise<SearchParamsRecord> };

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  redirect(`/events/past${formatSearchParamsQuery(await searchParams)}`);
}
```

## Send the user back after signing in

Don't forward a page's params to a sign-in page as they are. They can carry tokens, and a sign-in page that redirects to whatever it's given is an open redirect. Pass one return path instead, and check it's a path on your own site before redirecting to it.

The protected page builds the return path and sends it as one encoded param:

```tsx
// app/account/page.tsx
import {
  formatSearchParamsQuery,
  type SearchParamsRecord,
} from "@timonwa/react-hooks/next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

type AccountPageProps = { searchParams: Promise<SearchParamsRecord> };

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const session = await getSession();
  if (!session) {
    const returnTo = `/account${formatSearchParamsQuery(await searchParams)}`;
    redirect(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  }

  return <h1>Your account</h1>;
}
```

This helper accepts only a path on your own site. It resolves the value against a fixed base, so `//evil.example`, `https://evil.example` and `javascript:` URLs all fall back to `/`:

```ts
// lib/return-path.ts
// Any absolute URL resolves against this base; only a same-origin path keeps its origin.
const BASE_URL = "http://localhost";

/** A path on this site to send the user back to, or "/" when `value` isn't one. */
export function getSafeReturnPath(value: string | undefined): string {
  if (!value?.startsWith("/")) return "/";
  const url = new URL(value, BASE_URL);
  if (url.origin !== BASE_URL) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}
```

The sign-in page reads the param with `getFirstSearchParam` and checks it before using it:

```tsx
// app/sign-in/page.tsx
import {
  getFirstSearchParam,
  type SearchParamsRecord,
} from "@timonwa/react-hooks/next/server";
import { getSafeReturnPath } from "@/lib/return-path";

type SignInPageProps = { searchParams: Promise<SearchParamsRecord> };

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const returnTo = getSafeReturnPath(getFirstSearchParam(params.returnTo));

  return (
    <form action="/api/sign-in" method="post">
      <input type="hidden" name="returnTo" value={returnTo} />
      <label>
        Email
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <button type="submit">Send sign-in link</button>
    </form>
  );
}
```

Check the path again with `getSafeReturnPath` where you redirect after sign-in, because the user can edit a form field.

## Accessibility

These helpers don't render anything. A redirect moves the user to another page without a word. Make the page they land on say where they are, in its title and heading.

Related: [`useCursorListParams` and `usePagedListParams`](list-params.md) read a list's state from the same `searchParams`.
