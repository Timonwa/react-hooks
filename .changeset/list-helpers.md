---
"@timonwa/react-hooks": minor
---

New list helpers on `@timonwa/react-hooks/next` and `@timonwa/react-hooks/next/server`:

- `getFilterValues(filters, key)` reads a multi-choice filter's values as an array.
- `markSortableColumns(columns, sortFields)` marks each column the API can sort by with `isSortable`, so a header never offers a sort the API would refuse.
- `FILTER_VALUE_SEPARATOR` is the comma between a multi-choice filter's values.

**Renamed**: `getListPageRange` now takes `{ total, pageCount }` instead of `{ total, totalPages }`; rename `totalPages` where you call it. `ListPageRangeCounts`, `ListFilters` and `ListParamDefaults` are exported.

See the [list server helpers docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md#server-helpers).
