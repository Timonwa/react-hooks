---
"@timonwa/react-hooks": minor
---

New in `useCursorListParams` and `usePagedListParams`:

- `setFilterValues(key, values)` sets a multi-choice filter, written as one param with its values joined by a comma: `?status=active,paused`. Option values must not contain a comma.
- `clearFilters()` clears the search and returns every filter to its default in one history entry, keeping the sort and page size.
- Both hooks are generic over the filter keys. Pass `filterKeys` as an inline array, and a typo such as `setFilter("stauts", "live")` fails to compile.
- The result includes `filterSettings`, which `useListControls` reads.

**Renamed**: `UseCursorListParamsConfig`, `UsePagedListParamsConfig`, `ListParamConfig` and `HistoryMode` are now `UseCursorListParamsOptions`, `UsePagedListParamsOptions`, `ListParamOptions` and `ListHistoryMode`; update the type imports. The result types are exported as `UseCursorListParamsResult` and `UsePagedListParamsResult`.

See the [useCursorListParams and usePagedListParams docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md).
