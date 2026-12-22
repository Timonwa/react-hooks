# useCursorListParams and usePagedListParams

[← All hooks](../README.md)

Keep a list's page, page size, sort, search and filters in the URL, read the same way on the server and in the browser.

Refresh, Back and a shared link all show the same view. A Server Component reads the same state from its `searchParams` prop with the matching [server parser](#server-helpers). Import the hooks from `@timonwa/react-hooks/next`; they need Next.js 15.1 or later with the App Router.

The examples import from `@/lib/…` modules, which stand for your app's own data code.

## Choose a model

Pick the hook that matches how your API pages:

| Hook                  | For an API that                    | Moves between pages with                                                                                         |
| --------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `useCursorListParams` | Pages by cursor, as Firestore does | `goToNext` and `goToPrevious`, passing the cursor from the latest response. The page number is for display only. |
| `usePagedListParams`  | Pages by number or offset          | `setPage(page)`, to any page. `toQuery` maps the state onto the API's own param names.                           |

For a table's search box, filter menus, filter chips, sortable headers and paging, pass either hook's result to [`useListControls`](list-controls.md).

## Wrap the list in Suspense

Render the component that calls either hook inside `<Suspense>`. Both hooks read `useSearchParams()`, and on a prerendered route Next.js renders everything up to the nearest Suspense boundary in the browser. A production build fails when there's no boundary. Put it around the toolbar and table, not the whole page.

## Options

Both hooks take one options object, typed `UseCursorListParamsOptions` or `UsePagedListParamsOptions`. The server parsers take the first seven options, typed `ListParamOptions`:

| Option             | Type                                          | Default                              | What it does                                                                                               |
| ------------------ | --------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `defaultLimit`     | `number`                                      | `10`                                 | The page size while the URL has no `limit`. A `limit` that isn't a positive whole number falls back to it. |
| `maxLimit`         | `number`                                      | `50` (cursor), `100` (paged)         | The largest `limit` the URL can ask for. A bigger one is capped to it.                                     |
| `defaultSortBy`    | `string`                                      | `"createdAt"` (cursor), `""` (paged) | The sort field while the URL has none. `""` sends no sort.                                                 |
| `defaultSortOrder` | `"asc" \| "desc"`                             | `"desc"`                             | The sort order while the URL has none.                                                                     |
| `filterKeys`       | `readonly TFilterKey[]`                       | `[]`                                 | The params this list reads as filters.                                                                     |
| `filterDefaults`   | `Partial<Record<TFilterKey, string>>`         | `{}`                                 | A filter's value while the URL has none, such as a list that opens on `live`.                              |
| `noFilterValue`    | `string`                                      | `"all"`                              | The value that means "no filter". Change it only when a real filter value is the word `all`.               |
| `historyMode`      | `"push" \| "replace"`                         | `"push"`                             | Whether a change adds a history entry or replaces the current one.                                         |
| `transition`       | `readonly [boolean, TransitionStartFunction]` | The hook's own `useTransition()`     | A transition shared with the rest of the page, so every part shows the same wait.                          |
| `toQuery`          | `PagedListQueryMapper`                        | Sends `page` and `limit`             | `usePagedListParams` only. Maps the state onto your API's param names.                                     |

Pass `filterKeys` as an inline array and the hook infers its keys as the union `TFilterKey`. A typo such as `setFilter("stauts", "live")` then fails to compile, and `params.filters.status` is typed.

## Filters

- Only params named in `filterKeys` are read as filters. A param from a drawer, a tab or an OAuth callback never makes the list look filtered, and `reset()` leaves it in the URL.
- A filter can't use a key the list reserves for itself; the list ignores one in `filterKeys`. The cursor model reserves `limit`, `sortBy`, `sortOrder`, `search`, `cursor`, `dir`, `page` and `total`. The paged model reserves `limit`, `sortBy`, `sortOrder`, `search` and `page`.
- A filter in `filterDefaults` takes its default while the URL has no value for it. `params.filters` and `queryString` both carry the default, so the API gets the filter the page shows.
- Choosing a filter's default removes its param from the URL.
- Choosing "no filter" on a filter that has a default writes `?status=all`. Parsing drops `all`, so the API gets no `status` param.
- A multi-choice filter is one param with its values joined by a comma: `?status=active,paused`. Write it with `setFilterValues`, which drops duplicates and blank values, and read it with `getFilterValues`. Option values must not contain a comma, the `FILTER_VALUE_SEPARATOR`.

## History and the URL

- Each change pushes a history entry by default, so Back undoes a filter, sort or page. With `historyMode: "replace"`, changes replace the current entry instead.
- `setSearch` always replaces the entry, so a live search doesn't add one per keystroke. `submitSearch` follows `historyMode`, so it adds one entry in the default mode.
- Two actions in the same tick both apply. A handler that sets the page size and then a filter loses neither.
- Any change that means a different list returns to page 1: the page size, the sort, the search or a filter.
- Defaults stay out of the URL: page 1, the default page size and sort, and a filter's default. The URL shows only what's changed.
- Navigation runs in a transition with `scroll: false`. The route's Server Components fetch again, and `isPending` stays true until the new list renders.
- `isDirty` is true when the page size, sort, search or a filter differs from the list's defaults. A filter on its default doesn't count, and neither does the page. Use it to show a Clear button.

## Actions

Both hooks return these in `actions`:

| Action                         | What it does                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `setLimit(limit)`              | Sets the page size.                                                                                           |
| `setSort(sortBy, sortOrder)`   | Sets the sort field and order.                                                                                |
| `setSearch(value)`             | Sets the search and replaces the history entry, for searching as the user types.                              |
| `submitSearch(value)`          | Sets the search and follows `historyMode`, for a search the user submits.                                     |
| `setFilter(key, value)`        | Sets one filter. Pass its default or `"all"` to take it off.                                                  |
| `setFilters(values)`           | Sets several filters as one change, such as a date range's two ends, so Back undoes them together.            |
| `setFilterValues(key, values)` | Sets a multi-choice filter's values. An empty list means "all".                                               |
| `clearFilters()`               | Clears the search and returns every filter to its default, in one history entry. The sort and page size stay. |
| `reset()`                      | Removes every param the list owns. Other params in the URL stay.                                              |

## useCursorListParams

The hook takes the [options](#options) and is generic over the filter keys:

```ts
function useCursorListParams<TFilterKey extends string = string>(
  options?: UseCursorListParamsOptions<TFilterKey>,
): UseCursorListParamsResult<TFilterKey>;
```

It returns an object with these fields:

| Field            | Type                             | What it holds                                                                                |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------------------- |
| `params`         | `CursorListParams<TFilterKey>`   | The state read from the URL, described in the next table.                                    |
| `actions`        | `CursorListActions<TFilterKey>`  | The [shared actions](#actions), plus `goToFirst`, `goToNext`, `goToPrevious` and `goToLast`. |
| `queryString`    | `string`                         | The query string to send the API, from `buildCursorListQueryString`.                         |
| `isDirty`        | `boolean`                        | Whether anything but the page differs from the defaults.                                     |
| `isPending`      | `boolean`                        | Whether a navigation is still rendering.                                                     |
| `filterSettings` | `ListFilterSettings<TFilterKey>` | The `noFilterValue` and `filterDefaults` in use, for `useListControls`.                      |

`params` holds these fields:

| Field       | Type                                  | What it holds                                                                                                |
| ----------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `limit`     | `number`                              | The page size.                                                                                               |
| `sortBy`    | `string`                              | The sort field.                                                                                              |
| `sortOrder` | `"asc" \| "desc"`                     | The sort order.                                                                                              |
| `search`    | `string`                              | The search, or `""`.                                                                                         |
| `cursor`    | `string`                              | The cursor token from a previous response, or `""` on the first page.                                        |
| `direction` | `"" \| "forward" \| "back" \| "last"` | How the API reads `cursor`, described in the next list. Read from the URL's `dir` param.                     |
| `page`      | `number`                              | The page reached, counting from 1, for display. Always 1 when `direction` is `""`.                           |
| `total`     | `number \| undefined`                 | The total the first page reported, carried so later pages needn't count again. Only set when `direction` is. |
| `filters`   | `ListFilters<TFilterKey>`             | The filters in force, defaults included, by key.                                                             |

The URL and your API both carry it as `dir`; your API decides what it means for `cursor`. The values are:

- `""`: the first page, with no cursor.
- `"forward"`: the page after `cursor`, written by `goToNext`.
- `"back"`: the page before `cursor`, written by `goToPrevious`.
- `"last"`: the last page, with no cursor, written by `goToLast`.

`queryString` sends `limit`, `sortBy`, `sortOrder`, `search`, `cursor`, `dir` and `total`, then each filter. It leaves out empty values and `page`.

The pager actions take what the API reported:

- `goToNext(cursor, total?)` and `goToPrevious(cursor, total?)` take the cursor from the latest response, and do nothing when it's `null`.
- `goToLast(total?)` jumps to the last page, and `goToFirst()` returns to the first.
- Pass the `total` the API reported, so the URL carries it to later pages.

This toolbar filters events by status and pages through them. The pager buttons use `aria-disabled` rather than `disabled`, so focus stays on them at either end:

```tsx
"use client";
import { useCursorListParams } from "@timonwa/react-hooks/next";

type EventsToolbarProps = {
  nextCursor: string | null;
  previousCursor: string | null;
  total: number;
};

export function EventsToolbar({ nextCursor, previousCursor, total }: EventsToolbarProps) {
  const { params, actions, isDirty } = useCursorListParams({ filterKeys: ["status"] });

  return (
    <div>
      <label>
        Status
        <select
          value={params.filters.status ?? "all"}
          onChange={(event) => actions.setFilter("status", event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="live">Live</option>
          <option value="ended">Ended</option>
        </select>
      </label>
      <button
        type="button"
        aria-disabled={!isDirty}
        onClick={() => isDirty && actions.reset()}
      >
        Clear
      </button>
      <button
        type="button"
        aria-disabled={previousCursor === null}
        onClick={() => actions.goToPrevious(previousCursor, total)}
      >
        Previous page
      </button>
      <button
        type="button"
        aria-disabled={nextCursor === null}
        onClick={() => actions.goToNext(nextCursor, total)}
      >
        Next page
      </button>
    </div>
  );
}
```

The page that renders the toolbar is in [Server helpers](#server-helpers).

## usePagedListParams

The hook takes the [options](#options), including `toQuery`, and is generic over the filter keys:

```ts
function usePagedListParams<TFilterKey extends string = string>(
  options?: UsePagedListParamsOptions<TFilterKey>,
): UsePagedListParamsResult<TFilterKey>;
```

It returns the same fields as `useCursorListParams`, with two differences:

- `params` is a `PagedListParams<TFilterKey>`: `page` (counting from 1), `limit`, `sortBy` (`""` when unsorted), `sortOrder`, `search` and `filters`.
- `actions` adds `setPage(page)` to the shared actions. It goes to any page from 1 up, and page 1 leaves the URL. A `NaN` page, such as from an empty number field, goes to page 1. It doesn't know the page count, so stop at the last page yourself, or let `useListControls` do it.

`queryString` sends `page`, `limit`, `search` and the filters, leaving out empty values. It sends `sortBy` and `sortOrder` only when a sort is set.

For an API with its own param names, pass `toQuery`. This list fetches with TanStack Query and maps the page onto `skip` and `take`:

```tsx
"use client";
import { useQuery } from "@tanstack/react-query";
import { type PagedListQueryMapper, usePagedListParams } from "@timonwa/react-hooks/next";
import { fetchUsers } from "@/lib/users";

// Module level, so the hook gets the same function on every render.
const toSkipTake: PagedListQueryMapper<"role"> = (params) => ({
  skip: (params.page - 1) * params.limit,
  take: params.limit,
  search: params.search,
  ...params.filters,
});

export function UsersPager() {
  const { params, actions, queryString } = usePagedListParams({
    defaultLimit: 20,
    filterKeys: ["role"],
    toQuery: toSkipTake,
  });
  const { data } = useQuery({
    queryKey: ["users", queryString],
    queryFn: () => fetchUsers(queryString),
  });
  const pageCount = data?.pageCount ?? 1;
  const { page } = params;

  return (
    <nav aria-label="Users pages">
      <p>
        Page {page} of {pageCount}
      </p>
      <button
        type="button"
        aria-disabled={page <= 1}
        onClick={() => page > 1 && actions.setPage(page - 1)}
      >
        Previous page
      </button>
      <button
        type="button"
        aria-disabled={page >= pageCount}
        onClick={() => page < pageCount && actions.setPage(page + 1)}
      >
        Next page
      </button>
    </nav>
  );
}
```

Define `toQuery` at module level, as the example does. A new function on every render makes the hook build the query string again each time.

## Server helpers

`@timonwa/react-hooks/next/server` has no `"use client"` banner, so a Server Component can call these functions:

```ts
function parseCursorListParams<TFilterKey extends string = string>(
  searchParams: SearchParamsInput,
  options?: ListParamOptions<TFilterKey>,
): Promise<CursorListParams<TFilterKey>>;
function parsePagedListParams<TFilterKey extends string = string>(
  searchParams: SearchParamsInput,
  options?: ListParamOptions<TFilterKey>,
): Promise<PagedListParams<TFilterKey>>;
function parseCursorListSearchParams<TFilterKey extends string = string>(
  searchParams: URLSearchParams,
  options?: ListParamOptions<TFilterKey>,
): CursorListParams<TFilterKey>;
function parsePagedListSearchParams<TFilterKey extends string = string>(
  searchParams: URLSearchParams,
  options?: ListParamOptions<TFilterKey>,
): PagedListParams<TFilterKey>;
function buildCursorListQueryString(params: CursorListParams): string;
function buildPagedListQueryString(
  params: PagedListParams,
  toQuery?: PagedListQueryMapper,
): string;
function getListPageRange(
  params: { page: number; limit: number; direction?: string },
  counts: { total: number; pageCount: number },
): { page: number; from: number; to: number } | null;
function getFilterValues<TFilterKey extends string = string>(
  filters: Readonly<Partial<Record<TFilterKey, string>>>,
  key: TFilterKey,
): string[];
function markSortableColumns<TColumn extends { id: string }>(
  columns: readonly TColumn[],
  sortFields: readonly string[],
): (TColumn & { isSortable: boolean })[];
```

Each one does this:

| Function                                                    | What it does                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `parseCursorListParams`, `parsePagedListParams`             | Read a page's `searchParams` prop, awaiting it for you, exactly as the matching hook reads the URL. Pass the same options on both sides. |
| `parseCursorListSearchParams`, `parsePagedListSearchParams` | The same, from a `URLSearchParams`, such as a route handler's `request.nextUrl.searchParams`.                                            |
| `buildCursorListQueryString`, `buildPagedListQueryString`   | The query string to send the API, the same one the hook returns as `queryString`.                                                        |
| `getListPageRange`                                          | The numbers for a "11–20 of 41" line, in either model. `direction: "last"` resolves to the final page. Returns `null` when `total` is 0. |
| `getFilterValues`                                           | A multi-choice filter's values, trimmed, with blanks dropped. Returns `[]` when the filter isn't set, which means "all".                 |
| `markSortableColumns`                                       | Marks each column whose `id` is a sort field the API accepts, so a header never offers a sort the API would refuse.                      |

`getListPageRange`, `getFilterValues`, `markSortableColumns`, `NO_FILTER_VALUE` and `FILTER_VALUE_SEPARATOR` are also exported from `/next`, for Client Components. For reading other params from `searchParams`, see [getFirstSearchParam and formatSearchParamsQuery](search-params.md).

This page parses the URL, fetches the first page of events and renders the [toolbar](#usecursorlistparams) inside `<Suspense>`:

```tsx
// app/events/page.tsx
import {
  buildCursorListQueryString,
  parseCursorListParams,
  type SearchParamsRecord,
} from "@timonwa/react-hooks/next/server";
import { Suspense } from "react";
import { fetchEvents } from "@/lib/events";
import { EventsTable } from "./events-table";
import { EventsToolbar } from "./events-toolbar";

type EventsPageProps = { searchParams: Promise<SearchParamsRecord> };

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const params = await parseCursorListParams(searchParams, { filterKeys: ["status"] });
  const page = await fetchEvents(buildCursorListQueryString(params));

  return (
    <>
      <h1>Events</h1>
      <Suspense fallback={null}>
        <EventsToolbar
          nextCursor={page.nextCursor}
          previousCursor={page.previousCursor}
          total={page.total}
        />
      </Suspense>
      <EventsTable events={page.events} />
    </>
  );
}
```

## Constants and types

The constants each model is built from:

| Constant                     | Value                                                                                      | Exported from           |
| ---------------------------- | ------------------------------------------------------------------------------------------ | ----------------------- |
| `NO_FILTER_VALUE`            | `"all"`                                                                                    | `/next`, `/next/server` |
| `FILTER_VALUE_SEPARATOR`     | `","`                                                                                      | `/next`, `/next/server` |
| `CURSOR_LIST_RESERVED_KEYS`  | `["limit", "sortBy", "sortOrder", "search", "cursor", "dir", "page", "total"]`             | `/next/server`          |
| `PAGED_LIST_RESERVED_KEYS`   | `["limit", "sortBy", "sortOrder", "search", "page"]`                                       | `/next/server`          |
| `CURSOR_DIRECTIONS`          | `["forward", "back", "last"]`                                                              | `/next/server`          |
| `DEFAULT_CURSOR_LIST_CONFIG` | `{ defaultLimit: 10, maxLimit: 50, defaultSortBy: "createdAt", defaultSortOrder: "desc" }` | `/next/server`          |
| `DEFAULT_PAGED_LIST_CONFIG`  | `{ defaultLimit: 10, maxLimit: 100, defaultSortBy: "", defaultSortOrder: "desc" }`         | `/next/server`          |

Every type in the signatures is exported by name:

- From both `/next` and `/next/server`: `ListParamOptions`, `ListParamDefaults`, `ListFilters`, `ListSortOrder`, `ListPageRange`, `ListPageRangeCounts`, `CursorListParams`, `CursorDirection`, `PagedListParams` and `PagedListQueryMapper`.
- From `/next` only: `UseCursorListParamsOptions`, `UseCursorListParamsResult`, `UsePagedListParamsOptions`, `UsePagedListParamsResult`, `CursorListActions`, `PagedListActions`, `CommonListActions`, `ListUrlOptions`, `ListFilterSettings` and `ListHistoryMode`.
- From `/next/server` only: `SearchParamsInput`, a page's `searchParams` prop before or after it's awaited.

## Accessibility

The hooks change the URL; the page around them still has to tell the user what happened:

- Set `aria-busy={isPending}` on the list's region while it reloads, rather than only dimming it.
- Announce the outcome in a polite live region that stays mounted, such as "Showing 11–20 of 41 events". Take the numbers from `getListPageRange`.
- Navigation keeps the scroll position, so after a page change move focus to the list's heading, with `tabIndex={-1}` on it. Otherwise keyboard users stay on the pager with no sign the rows changed.
- Give the search box and every filter control a visible label.

[`useListControls`](list-controls.md#accessibility) covers the rest of a table's controls: sortable headers, the pager and filter chips.
