# useListControls

[← All hooks](../README.md)

Everything a table's or list's controls need — search box, filters, filter chips, sorting, paging and empty states — from one list state.

```ts
useListControls(
  list: ReturnType<typeof useCursorListParams> | ReturnType<typeof usePagedListParams>,
  config: {
    totalRows: number;            // every row the API matched, across all pages
    pageSize?: number;            // the page size the API used, if it ignores the one asked for
    search?: {
      label: string;              // the search box's accessible name: "Search users"
      placeholder?: string;
      maxLength?: number;
      mode?: "live" | "submit";   // default: "live" — search after a pause in typing
      debounceMs?: number;        // default: 300
    };
    filters?: {
      key: string;                // a key in the list's filterKeys
      label: string;
      options: { value: string; label: string; count?: number }[];
      multiple?: boolean;         // several values at once; default: one
      allLabel?: string;          // single-choice "everything" option; default: "All"
    }[];
    sortOptions?: { value: string; label: string }[]; // leave out for a list that can't be sorted
    rowsPerPageOptions?: number[];                     // e.g. [10, 25, 50]
    cursors?: { next: string | null; previous: string | null }; // cursor lists: from the API's response
  },
): {
  search?: { value; onChange; onSubmit; clear; label; placeholder?; maxLength? };
  filters: (SingleFilter | MultiFilter)[];
  activeFilters: { key; label; value; valueLabel; remove }[]; // one chip per applied value
  sort?: { options; sortBy; sortOrder; onChange; getColumnSort(columnId) };
  pagination: NumberedPages | CursorPages;  // `kind` tells them apart
  range: { page; from; to; total } | null;   // "Showing 11–20 of 41"
  status: "loading" | "results" | "no-matches" | "empty";
  isFiltered: boolean;                       // a search or filter is narrowing the list
  isDirty: boolean;                          // anything differs from the defaults
  busy: boolean;
  clearFilters: () => void;                  // search and filters, keeping the sort
  reset: () => void;                         // everything the list owns
}
```

A headless hook: it returns state and handlers, and your components draw them. Pass it the result of [`useCursorListParams` or `usePagedListParams`](list-params.md) — the list state lives in the URL there — plus what the API reported and the controls the table offers. It works for both paging styles; `pagination.kind` is `"pages"` for numbered pages and `"cursor"` for cursor lists.

## What each part does

- **Search.** In `live` mode the box searches once typing pauses (300 ms), replacing the history entry so typing doesn't flood Back; in `submit` mode it waits for `onSubmit` (Enter) and adds one entry. `value` is what's typed, which can run ahead of the URL while a search waits; a search changed elsewhere (Back, `reset`) replaces it, but letters typed while an earlier search is still reaching the URL are kept.
- **Filters.** A single-choice filter (`multiple` left out) puts an "All" option first and reports one `value`. A multi-choice filter reports `values` (empty means all), with `onChange(values)` and `toggle(value)`, and is written to the URL as `?status=active,paused`. A filter's own default from the list's `filterDefaults` counts as unfiltered.
- **Filter chips.** `activeFilters` has one entry per applied value — `Status: Paused` — with `remove()`. Show them with a "Clear all" button wired to `clearFilters`.
- **Sorting.** `sort` drives a sort menu. For sortable column headers, `getColumnSort(columnId)` returns the column's `direction`, its `ariaSort` value, and `toggle()`, which sorts an unsorted column ascending and flips a sorted one.
- **Paging.** Numbered pages give `page`, `pageCount` and `onPageChange` (clamped to the pages that exist). Cursor pages give `hasPrevious`, `hasNext` and `goToFirst`, `goToPrevious`, `goToNext`, `goToLast`, carrying `totalRows` so later pages needn't count again. Both give `rowsPerPage`, `rowsPerPageOptions` and `onRowsPerPageChange`.
- **Status.** `loading` while the list re-renders with new params; `no-matches` when a search or filter leaves nothing; `empty` when there's nothing at all yet; `results` otherwise. The two empty states need different messages and actions — "No users match these filters" with a Clear button, versus "No users yet" with a way to add one.

## Laying out a table

Keep a table's controls together: the toolbar (search, filters, sort) above the table, the footer (paging, the range) below, all inside one section with one label, all reading this one hook. Build them as separate components so a page can leave a part out, but give each table its own instance — a single toolbar shouldn't drive two tables. Only page-wide filters, such as a dashboard's date range, belong outside a table.

## Accessibility

- Wrap the toolbar, table and footer in a `<section aria-label="Users">` (or `aria-labelledby` pointing at the table's heading), and set `aria-busy={busy}` on it while the list reloads.
- Give the search box its `label` (a `<label>` or `aria-label`) and `type="search"`, and each filter control its `label`.
- Put `aria-sort={getColumnSort(id).ariaSort}` on each sortable `<th>`, with a `<button>` inside it that calls `toggle()`.
- Announce the outcome in a polite live region that stays mounted — "Showing 11–20 of 45 users" from `range`, or the empty-state message from `status` — rather than relying on the table changing.
- After a page change, move focus to the table or its heading (with `tabIndex={-1}`): navigation keeps the scroll position, so keyboard users would otherwise stay on the pager with no sign the rows changed.
- Mark the current page in a numbered pager with `aria-current="page"`, and give each filter chip's remove button a name that says what it removes — "Remove Status: Paused".

## Example

```tsx
"use client";
import { useListControls, usePagedListParams } from "@timonwa/react-hooks/next";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];
const SORT_OPTIONS = [
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Created" },
];

export function UsersTable({ rows, total }: { rows: User[]; total: number }) {
  const list = usePagedListParams({ defaultLimit: 25, filterKeys: ["status"] });
  const controls = useListControls(list, {
    totalRows: total,
    search: { label: "Search users", placeholder: "Name or email" },
    filters: [{ key: "status", label: "Status", options: STATUS_OPTIONS, multiple: true }],
    sortOptions: SORT_OPTIONS,
    rowsPerPageOptions: [25, 50, 100],
  });
  const { search, activeFilters, sort, range, status } = controls;

  return (
    <section aria-label="Users" aria-busy={controls.busy}>
      {search && (
        <input
          type="search"
          aria-label={search.label}
          placeholder={search.placeholder}
          value={search.value}
          onChange={(event) => search.onChange(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && search.onSubmit()}
        />
      )}
      {activeFilters.map((chip) => (
        <button key={`${chip.key}-${chip.value}`} type="button" onClick={chip.remove}>
          Remove {chip.label}: {chip.valueLabel}
        </button>
      ))}
      {controls.isFiltered && <button onClick={controls.clearFilters}>Clear all</button>}

      <table>
        <thead>
          <tr>
            <th aria-sort={sort?.getColumnSort("name").ariaSort}>
              <button type="button" onClick={sort?.getColumnSort("name").toggle}>Name</button>
            </th>
          </tr>
        </thead>
        <tbody>{rows.map((user) => <tr key={user.id}><td>{user.name}</td></tr>)}</tbody>
      </table>

      <p role="status">
        {status === "no-matches" && "No users match these filters."}
        {status === "empty" && "No users yet."}
        {status === "results" && range && `Showing ${range.from}–${range.to} of ${range.total} users`}
      </p>
    </section>
  );
}
```

Wrap the component that calls these hooks in `<Suspense>`, as with the list hooks — they read `useSearchParams()`.
