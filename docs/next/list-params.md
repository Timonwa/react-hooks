# useCursorListParams and usePagedListParams

[← All hooks](../README.md)

These hooks use `next/navigation`, so they need the App Router and Next.js 15.1 or later. Keeping state in the URL means refresh, Back, and open-in-new-tab all land on the same view, and a Server Component can read the same state from its `searchParams` prop.

## Which one to use

Pick by how the API pages. **`useCursorListParams`** is for a backend that pages by cursor, as Firestore does — "next" and "previous" carry a cursor token from the last response, and the page number is display-only. **`usePagedListParams`** is for a backend that pages by number or offset, typically one another team builds — any page can be jumped to, and `toQuery` maps the state onto the API's own param names.

Both behave the same way everywhere else:

- **Filters are an allowlist.** Only params named in `filterKeys` are read as filters. A param that a drawer, a tab, or an OAuth callback put in the URL is never mistaken for one, never makes the list look filtered, and survives `reset()`.
- **Defaults stay out of the URL.** The default limit and sort, page 1, and the "no filter" value (`"all"`, or a filter's entry in `filterDefaults`) are removed rather than written, so the URL only shows what's changed.
- **Any change that means a different list returns to page 1.**
- **History:** changes push an entry by default, so Back undoes a filter, sort, or page. `setSearch` (live, as the user types) always replaces; `submitSearch` pushes once. Two actions in the same tick both apply.
- **Navigation runs in a transition** with `scroll: false`, so the route's Server Components refetch and `isPending` can drive a loading state. Pass `transition` to share one `useTransition` with the rest of the page.
- **`isDirty`** is true when the limit, sort, search, or filters differ from the defaults — the cue for a Clear button. Being on a later page doesn't count.

**Wrap the list in `<Suspense>`.** Both hooks read `useSearchParams()`, and Next.js requires a Suspense boundary above any client component that does, or a statically rendered page fails to build. Put the boundary around the toolbar and table, not the whole page.

**Accessibility.** The hooks change the URL; the page around them still has to tell people what happened:

- Set `aria-busy={isPending}` on the list region while it reloads, rather than only dimming it.
- Announce the outcome in a polite live region that stays mounted — "Showing 11–20 of 41 events", or "No events match these filters" — using [`getListPageRange`](#server-helpers) for the numbers.
- Navigation uses `scroll: false`, so after a page change move focus to the list's heading or the table (with `tabIndex={-1}`), or keyboard users stay on the pager with no sign the rows changed.
- Debounce live search before calling `setSearch` — every call is a navigation — with [`useDebouncedValue`](../timing/use-debounced-value.md), and give the search input a label.
- Mark the current page in a pager with `aria-current="page"`, and the active sort column header with `aria-sort`.

Shared config, on top of each hook's own:

```ts
{
  defaultLimit?: number;                   // default: 10
  maxLimit?: number;                       // default: 50 (cursor), 100 (paged) — a hand-edited ?limit= is capped
  defaultSortBy?: string;                  // default: "createdAt" (cursor), "" — no sort sent (paged)
  defaultSortOrder?: "asc" | "desc";       // default: "desc"
  filterKeys?: readonly string[];          // the filter params this list owns
  filterDefaults?: Record<string, string>; // a filter's own default, where it isn't "all"
  noFilterValue?: string;                  // default: "all"
  historyMode?: "push" | "replace";        // default: "push"
  transition?: [boolean, TransitionStartFunction];
}
```

Shared actions: `setLimit(limit)`, `setSort(sortBy, sortOrder)`, `setSearch(value)`, `submitSearch(value)`, `setFilter(key, value)`, `setFilters(values)`, `setFilterValues(key, values)`, `clearFilters()`, `reset()`.

- **Multi-choice filters.** `setFilterValues("status", ["active", "paused"])` writes one param, `?status=active,paused` — the shape most list APIs accept as it is — deduplicated, and removed when the list is empty. Read the values back with `getFilterValues(params.filters, "status")`. Option values must not contain a comma (`FILTER_VALUE_SEPARATOR`).
- **`clearFilters()`** clears the search and every filter in one history entry, keeping the sort and page size. `reset()` clears everything the list owns.

For a table's search box, filter menus, chips, sortable headers and paging, build on either hook with [`useListControls`](list-controls.md).

## useCursorListParams

```ts
useCursorListParams(config?): {
  params: CursorListParams; // { limit, sortBy, sortOrder, search, cursor, dir, page, total?, filters }
  actions: CursorListActions; // shared actions + goToFirst, goToLast, goToNext, goToPrevious
  queryString: string;        // ready to send to the API
  isDirty: boolean;
  isPending: boolean;
  filterSettings: ListFilterSettings; // how filter choices map to the URL, for useListControls
}
```

`goToNext(cursor, total?)` and `goToPrevious(cursor, total?)` take the cursors the API returned and do nothing when it's `null`. `goToLast(total?)` jumps to the end. Pass the `total` the first page reported, so later pages carry it in the URL and the API needn't count again.

```tsx
"use client";
import { useCursorListParams } from "@timonwa/react-hooks/next";

function EventsToolbar({ nextCursor, prevCursor, total }: PageInfo) {
  const { params, actions, isDirty, isPending } = useCursorListParams({ filterKeys: ["status"] });
  return (
    <>
      <select value={params.filters.status ?? "all"} onChange={(e) => actions.setFilter("status", e.target.value)}>
        <option value="all">All</option>
        <option value="live">Live</option>
      </select>
      {isDirty && <button onClick={actions.reset}>Clear</button>}
      <button disabled={!prevCursor || isPending} onClick={() => actions.goToPrevious(prevCursor, total)}>Previous</button>
      <button disabled={!nextCursor || isPending} onClick={() => actions.goToNext(nextCursor, total)}>Next</button>
    </>
  );
}
```

## usePagedListParams

```ts
usePagedListParams(config?: { ...shared; toQuery?: PagedListQueryMapper }): {
  params: PagedListParams;  // { page, limit, sortBy, sortOrder, search, filters }
  actions: PagedListActions; // shared actions + setPage(page)
  queryString: string;       // page & limit by default, or whatever toQuery returns
  isDirty: boolean;
  isPending: boolean;
  filterSettings: ListFilterSettings;
}
```

`setPage(page)` jumps to any page; page 1 leaves the URL. The query string sends `page`, `limit`, `search`, the filters, and `sortBy`/`sortOrder` only when a sort is set. For an API with its own names, pass `toQuery` — a stable, module-level function, since a new one each render rebuilds the query string.

```tsx
"use client";
import { type PagedListQueryMapper, usePagedListParams } from "@timonwa/react-hooks/next";

const toSkipTake: PagedListQueryMapper = (p) => ({
  skip: (p.page - 1) * p.limit,
  take: p.limit,
  search: p.search,
  ...p.filters,
});

function UsersTable() {
  const { params, actions, queryString } = usePagedListParams({
    defaultLimit: 20,
    filterKeys: ["role"],
    toQuery: toSkipTake,
  });
  const { data } = useQuery({ queryKey: ["users", queryString], queryFn: () => fetchUsers(queryString) });
  return <Pagination page={params.page} totalPages={data?.totalPages ?? 1} onChange={actions.setPage} />;
}
```

## Server helpers

```ts
parseCursorListParams(searchParams: SearchParamsInput, config?): Promise<CursorListParams>
parsePagedListParams(searchParams: SearchParamsInput, config?): Promise<PagedListParams>
buildCursorListQueryString(params: CursorListParams): string
buildPagedListQueryString(params: PagedListParams, toQuery?: PagedListQueryMapper): string
getListPageRange(params: { page; limit; dir? }, result: { total; totalPages }): { page; from; to } | null
getFilterValues(filters: Record<string, string>, key: string): string[]
withSortableColumns<T extends { id: string }>(columns: readonly T[], sortFields: readonly string[]): (T & { sortable: boolean })[]
```

`@timonwa/react-hooks/next/server` has no `"use client"` banner, so a Server Component can call these. `parseCursorListParams` and `parsePagedListParams` take a page's `searchParams` prop (awaited for you) and read it exactly as the matching hook does on the client — pass the same `filterKeys` and defaults on both sides. The `…SearchParams` variants take a `URLSearchParams` instead. `getListPageRange` gives the numbers for a "11–20 of 41" line in either model. `withSortableColumns` marks the columns whose `id` is one of the sort fields the API accepts, so a header never offers a sort the API would refuse. These last three are also exported from `/next` for client components. For reading other params from `searchParams`, see [search params](search-params.md).

```tsx
// app/events/page.tsx
import {
  buildCursorListQueryString,
  parseCursorListParams,
  type SearchParamsInput,
} from "@timonwa/react-hooks/next/server";

export default async function EventsPage({ searchParams }: { searchParams: SearchParamsInput }) {
  const params = await parseCursorListParams(searchParams, { filterKeys: ["status"] });
  const page = await fetchEvents(buildCursorListQueryString(params));
  return <EventsTable page={page} />;
}
```
