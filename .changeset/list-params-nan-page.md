---
"@timonwa/react-hooks": patch
---

`usePagedListParams`'s `setPage(NaN)`, such as from an empty number field, goes to page 1 instead of writing `page=NaN` to the URL. See the [list hooks docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md).
