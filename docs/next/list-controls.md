# useListControls

[← All hooks](../README.md)

The state and handlers a list's or table's controls need: search, filters, filter chips, sorting, paging and empty states.

Pass it the result of [`useCursorListParams` or `usePagedListParams`](list-params.md), which keep the list's state in the URL. Add what the API reported and the controls the table offers. It returns state and handlers for each control, and your components draw them. Import it from `@timonwa/react-hooks/next`.

The examples import from `@/lib/…` modules, which stand for your app's own data code.

## Signature

The hook takes the list hook's result and an options object, and is generic over the list's filter keys:

```ts
function useListControls<TFilterKey extends string = string>(
  list: UseCursorListParamsResult<TFilterKey> | UsePagedListParamsResult<TFilterKey>,
  options: UseListControlsOptions<TFilterKey>,
): UseListControlsResult<TFilterKey>;
```

## Options

`UseListControlsOptions` holds what the API reported and which controls to build:

| Option            | Type                                                 | Default            | What it does                                                                    |
| ----------------- | ---------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------- |
| `rowCount`        | `number \| null`                                     | Required           | Every row the API matched, across all pages. `null` when the API doesn't count. |
| `hasNext`         | `boolean`                                            | `false`            | Paged lists with no total: whether a further page exists.                       |
| `apiPageSize`     | `number`                                             | The list's `limit` | The page size the API used, when it ignores the one asked for.                  |
| `search`          | `ListControlsSearchOptions`                          | None               | Builds a search box. Its fields are in the next table.                          |
| `filters`         | `readonly ListControlsFilterOptions<TFilterKey>[]`   | `[]`               | Builds one filter control each. Their fields are in the table after that.       |
| `sortOptions`     | `readonly { value: string; label: string }[]`        | None               | The fields the API can sort by. Leave it out for a list that can't be sorted.   |
| `pageSizeOptions` | `readonly number[]`                                  | `[]`               | The page sizes to offer, such as `[10, 25, 50]`.                                |
| `cursors`         | `{ next: string \| null; previous: string \| null }` | Both `null`        | Cursor lists only: the cursors from the API's latest response.                  |

`search` takes these fields:

| Field         | Type                 | Default  | What it does                                                                        |
| ------------- | -------------------- | -------- | ----------------------------------------------------------------------------------- |
| `label`       | `string`             | Required | The search box's accessible name, such as "Search users".                           |
| `placeholder` | `string`             | None     | Example text for the box. It doesn't replace the label.                             |
| `maxLength`   | `number`             | None     | The longest search the API takes. Typing stops there.                               |
| `mode`        | `"live" \| "submit"` | `"live"` | `live` searches once typing pauses; `submit` waits for Enter.                       |
| `debounceMs`  | `number`             | `300`    | In `live` mode, how long typing must pause before the search runs, in milliseconds. |

Each entry in `filters` takes these fields:

| Field      | Type                                                          | Default  | What it does                                                                      |
| ---------- | ------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| `key`      | `TFilterKey`                                                  | Required | The URL key and API param. It must be in the list's `filterKeys`.                 |
| `label`    | `string`                                                      | Required | The control's label, such as "Status".                                            |
| `options`  | `readonly { value: string; label: string; count?: number }[]` | Required | The choices. `count` is how many rows have that value, where the API reports it.  |
| `multiple` | `boolean`                                                     | `false`  | Allows several values at once, written as `?status=active,paused`.                |
| `allLabel` | `string`                                                      | `"All"`  | Single-choice only: the label of the "everything" choice, such as "All statuses". |

## Result

`UseListControlsResult` holds one part per control:

| Field           | Type                                                | What it holds                                                                                     |
| --------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `search`        | `ListControlsSearch \| undefined`                   | The search box's state and handlers. Undefined without the `search` option.                       |
| `filters`       | `ListControlsFilter<TFilterKey>[]`                  | One entry per filter, single-choice or multi-choice.                                              |
| `activeFilters` | `ListControlsActiveFilter<TFilterKey>[]`            | One entry per applied value, for a removable chip.                                                |
| `sort`          | `ListControlsSort \| undefined`                     | The sort menu's state and column headers. Undefined without `sortOptions`.                        |
| `pagination`    | `ListControlsPagination`                            | The pager's state and handlers, by model.                                                         |
| `range`         | `ListControlsRange \| null`                         | The rows on screen, for a "Showing 11–20 of 41" line. `null` when there are no rows, or no total. |
| `status`        | `"loading" \| "results" \| "no-matches" \| "empty"` | Which state the list is in.                                                                       |
| `isFiltered`    | `boolean`                                           | Whether a search or an applied filter narrows the list.                                           |
| `isDirty`       | `boolean`                                           | Whether anything but the page differs from the list's defaults.                                   |
| `isPending`     | `boolean`                                           | Whether a navigation is still rendering.                                                          |
| `clearFilters`  | `() => void`                                        | Clears the search and returns every filter to its default, keeping the sort and page size.        |
| `reset`         | `() => void`                                        | Clears everything the list owns.                                                                  |

## Search

`search` is a `ListControlsSearch`: `value`, `onChange(value)`, `onSubmit()`, `clear()`, and the `label`, `placeholder` and `maxLength` you passed.

- `value` is what's typed, which can run ahead of the URL while a search waits. Wire it to the input's `value`.
- In `live` mode, the search runs once typing has paused for `debounceMs`. It replaces the history entry, so typing doesn't add entries to Back.
- `onSubmit()` runs the search at once, as one history entry in the list's default `push` mode. Call it on Enter, in either mode.
- `clear()` empties the box and runs the empty search.
- A search changed elsewhere, by Back or `reset`, replaces `value`. Letters typed while an earlier search is still reaching the URL are kept.

## Filters

Each entry in `filters` is a `ListControlsSingleFilter` or a `ListControlsMultiFilter`; check `multiple` to tell them apart.

- A single-choice filter has `options` with an "All" choice first, one `value` and `onChange(value)`. With a default in the list's `filterDefaults`, `value` is that default until the user picks another.
- A multi-choice filter has `values`, where an empty list means "all", plus `onChange(values)` and `toggle(value)`.

`activeFilters` has one `ListControlsActiveFilter` per applied value, such as Status: Paused. Each has `key`, `label`, `value`, `valueLabel` and `remove()`.

- A single-choice filter on its default, or on "All", has no chip and doesn't count toward `isFiltered`. Its chip's `remove()` returns it to its default, or to "All" when it has none.
- A multi-choice filter gets a chip for every value, its defaults included, and each counts toward `isFiltered`.

## Sorting

`sort` is a `ListControlsSort`: the `options` you passed, the current `sortBy` and `sortOrder`, and `onChange(sortBy, sortOrder)` for a sort menu.

For sortable column headers, `getColumnSort(columnId)` returns a `ListControlsColumnSort`:

- `sortOrder`: `"asc"` or `"desc"` when the list is sorted by this column, otherwise `null`.
- `ariaSort`: `"ascending"` or `"descending"` for the header's `aria-sort`, otherwise `undefined`, so only the sorted column carries the attribute.
- `toggle()`: sorts by this column ascending, or flips the order when it's already the sort.

## Paging

`pagination` is a `ListControlsPagedPagination` or a `ListControlsCursorPagination`; check `kind` to tell them apart. Both have `pageSize`, `pageSizeOptions` and `onPageSizeChange(pageSize)`.

| `kind`     | From                  | Also has                                                                                                                        |
| ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `"paged"`  | `usePagedListParams`  | `page`, `pageCount` and `onPageChange(page)`, which keeps the page between 1 and `pageCount`, and sends a `NaN` page to page 1. |
| `"cursor"` | `useCursorListParams` | `page` and `pageCount` for display, `hasPrevious`, `hasNext`, and `goToFirst()`, `goToPrevious()`, `goToNext()`, `goToLast()`.  |

Both have `isTotalKnown`, which is false when `rowCount` is `null` and no total is known. With a total, `pageCount` is the total divided by the page size, rounded up, and at least 1. Without one, `pageCount` is the current page, plus one when there's a next page: `hasNext` for a paged list, or a next cursor for a cursor list. So a numbered pager offers one page ahead at a time.

The cursor actions use the `cursors` you passed and carry the total in the URL, so later pages needn't count again. With `rowCount` set to `null`, a cursor list uses the total the URL already carries. `goToPrevious()` does nothing when `hasPrevious` is false, and `goToNext()` does nothing when `hasNext` is false.

## Range and status

`range` is a `ListControlsRange`: `page`, `from`, `to` and `rowCount`, or `null` when the total is 0 or unknown.

`status` tells the four states apart, so each gets its own message:

- `loading`: the list is rendering with new params.
- `results`: there are rows to show, or the API reported no total.
- `no-matches`: a search or filter leaves nothing. Offer a way to clear the filters.
- `empty`: there's nothing at all yet. Offer a way to add the first item.

## Example

Wrap the component that calls the hooks in `<Suspense>`, because the list hooks read `useSearchParams()`. A production build of a prerendered route fails without the boundary, as [the list hooks page](list-params.md#wrap-the-list-in-suspense) explains.

Keep a table's controls in one section with one label: the toolbar above the table, the status and pager below. Call the hooks once per table and pass the result down, so the toolbar and pager can be separate components without driving two lists. This component builds the controls and renders the table:

```tsx
"use client";
import { useListControls, usePagedListParams } from "@timonwa/react-hooks/next";
import { useRef } from "react";
import type { User } from "@/lib/users";
import { UsersPager } from "./users-pager";
import { UsersToolbar } from "./users-toolbar";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

type UsersTableProps = { users: User[]; rowCount: number };

export function UsersTable({ users, rowCount }: UsersTableProps) {
  const list = usePagedListParams({ defaultLimit: 25, filterKeys: ["status"] });
  const controls = useListControls(list, {
    rowCount,
    search: { label: "Search users", placeholder: "Name or email" },
    filters: [
      { key: "status", label: "Status", options: STATUS_OPTIONS, multiple: true },
    ],
    sortOptions: [{ value: "name", label: "Name" }],
    pageSizeOptions: [25, 50, 100],
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { range, status } = controls;
  const nameSort = controls.sort?.getColumnSort("name");

  return (
    <section aria-labelledby="users-heading" aria-busy={controls.isPending}>
      <h2 id="users-heading" ref={headingRef} tabIndex={-1}>
        Users
      </h2>
      <UsersToolbar controls={controls} />
      <table>
        <thead>
          <tr>
            <th aria-sort={nameSort?.ariaSort}>
              <button type="button" onClick={nameSort?.toggle}>
                Name
              </button>
            </th>
            <th>Email</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status">
        {status === "loading" && "Loading users…"}
        {status === "no-matches" && "No users match these filters."}
        {status === "empty" && "No users yet."}
        {status === "results" &&
          range &&
          `Showing ${range.from}–${range.to} of ${range.rowCount} users`}
      </p>
      <UsersPager
        pagination={controls.pagination}
        onPageChange={() => headingRef.current?.focus()}
      />
    </section>
  );
}
```

The toolbar draws the search box, the status checkboxes and a chip per applied filter. When a chip's button goes away, focus moves to the chip group rather than dropping to the page:

```tsx
"use client";
import type { UseListControlsResult } from "@timonwa/react-hooks/next";
import { useRef } from "react";

type UsersToolbarProps = { controls: UseListControlsResult<"status"> };

export function UsersToolbar({ controls }: UsersToolbarProps) {
  const { search, filters, activeFilters, isFiltered } = controls;
  // Focus lands here when a chip's button goes away, instead of on <body>.
  const chipsRef = useRef<HTMLDivElement>(null);

  return (
    <div>
      {search && (
        <label>
          {search.label}
          <input
            type="search"
            placeholder={search.placeholder}
            maxLength={search.maxLength}
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && search.onSubmit()}
          />
        </label>
      )}
      {filters.map(
        (filter) =>
          filter.multiple && (
            <fieldset key={filter.key}>
              <legend>{filter.label}</legend>
              {filter.options.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    checked={filter.values.includes(option.value)}
                    onChange={() => filter.toggle(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
          ),
      )}
      <div ref={chipsRef} tabIndex={-1} role="group" aria-label="Applied filters">
        {activeFilters.map((chip) => (
          <button
            key={`${chip.key}-${chip.value}`}
            type="button"
            onClick={() => {
              chip.remove();
              chipsRef.current?.focus();
            }}
          >
            Remove {chip.label}: {chip.valueLabel}
          </button>
        ))}
        <button
          type="button"
          aria-disabled={!isFiltered}
          onClick={() => isFiltered && controls.clearFilters()}
        >
          Clear all filters
        </button>
      </div>
    </div>
  );
}
```

The pager draws numbered pages and the page-size menu. A cursor list would check for `kind === "cursor"` and draw Previous and Next buttons from `hasPrevious` and `hasNext` instead:

```tsx
"use client";
import type { ListControlsPagination } from "@timonwa/react-hooks/next";

type UsersPagerProps = { pagination: ListControlsPagination; onPageChange: () => void };

export function UsersPager({ pagination, onPageChange }: UsersPagerProps) {
  if (pagination.kind !== "paged") return null;
  const pages = Array.from({ length: pagination.pageCount }, (_, index) => index + 1);

  return (
    <nav aria-label="Users pages">
      <ul>
        {pages.map((page) => (
          <li key={page}>
            <button
              type="button"
              aria-current={page === pagination.page ? "page" : undefined}
              onClick={() => {
                pagination.onPageChange(page);
                onPageChange();
              }}
            >
              Page {page}
            </button>
          </li>
        ))}
      </ul>
      <label>
        Rows per page
        <select
          value={pagination.pageSize}
          onChange={(event) => pagination.onPageSizeChange(Number(event.target.value))}
        >
          {pagination.pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
    </nav>
  );
}
```

Only filters that apply to the whole page, such as a dashboard's date range, belong outside a table's section.

## Accessibility

The hook returns state; the wiring that makes the controls usable is yours:

- Wrap the toolbar, table and pager in a `<section>` named by the table's heading through `aria-labelledby`. Set `aria-busy={isPending}` on it while the list reloads.
- Give the search box a visible `<label>` with the `label` you passed, and `type="search"`. Give each filter control a visible label too: a `<legend>` for a group of checkboxes.
- Put `aria-sort={getColumnSort(id).ariaSort}` on each sortable `<th>`, with a `<button>` inside it that calls `toggle()`. Only the sorted column gets the attribute.
- Announce the outcome in a polite live region that stays mounted. Use `range` for "Showing 11–20 of 41 users", or the message for `status`.
- After a page change, move focus to the table's heading, with `tabIndex={-1}` on it. Navigation keeps the scroll position, so keyboard users would otherwise stay on the pager with no sign the rows changed.
- Mark the current page in a numbered pager with `aria-current="page"`. Use `aria-disabled` rather than `disabled` on Previous and Next, so focus stays on them at either end.
- Name each chip's remove button after what it removes, such as "Remove Status: Paused". When a chip goes away, move focus to something that stays, such as the chip group.

## Types

Every type in the signature and result is exported from `@timonwa/react-hooks/next`: `UseListControlsOptions`, `UseListControlsResult`, `ListControlsSearchOptions`, `ListControlsFilterOptions`, `ListControlsOption`, `ListControlsCursors`, `ListControlsSearch`, `ListControlsFilter`, `ListControlsSingleFilter`, `ListControlsMultiFilter`, `ListControlsActiveFilter`, `ListControlsSort`, `ListControlsColumnSort`, `ListControlsPagination`, `ListControlsPagedPagination`, `ListControlsCursorPagination`, `ListControlsPageSize`, `ListControlsRange` and `ListControlsStatus`.
