---
"@timonwa/react-hooks": minor
---

**Behavior change** in `useCursorListParams`, `usePagedListParams` and the server parsers, for lists that pass `filterDefaults`:

- A filter's default is now filled in while the URL has no value for it. `params.filters` and `queryString` carry it, so the API gets the filter the page shows. Before, both left it out, so the API filtered nothing unless it applied the same default itself.
- Choosing "all" on such a filter still writes `?status=all` to the URL, but parsing now drops it. The API gets no `status` param, where before it received `status=all`.

If your API or your own code already added the default when `params.filters` lacked it, remove that. If it read `"all"` from `params.filters`, check for the key's absence instead.

`filterDefaults` and `noFilterValue` are now options of the parsers too, as part of `ListParamOptions`. Pass the same values to `parseCursorListParams` or `parsePagedListParams` as to the hook, so the server and the browser read the URL the same way.

See the [filters section of the list hooks docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md#filters).
