---
"@timonwa/react-hooks": minor
---

Add `useListControls` to `@timonwa/react-hooks/next`: a headless hook that turns `useCursorListParams` or `usePagedListParams` into everything a table's controls need — search (live or on submit), single- and multi-choice filters, removable filter chips, a sort menu and sortable column headers with `aria-sort`, numbered or cursor paging, the "11–20 of 41" range, and a status that tells "no matches" from "nothing yet".

The list hooks gain `setFilterValues` (multi-choice filters, written as `?status=active,paused`), `clearFilters` (search and filters in one step, keeping the sort) and a `filterSettings` field. New helpers: `getFilterValues` and `withSortableColumns` on `/next` and `/next/server`; `getFirstSearchParam`, `formatSearchParamsQuery` and the `SearchParamsRecord` type on `/next/server`; and `getErrorBoundaryDetail` on `/next`, which shows an error's message in development and its digest in production.
