---
"@timonwa/react-hooks": minor
---

`useListControls` works with an API that doesn't count its rows. Pass `rowCount: null`, and `hasNext` for a paged list. `pageCount` is then the current page plus one when there's a next page, `range` is `null`, and the new `isTotalKnown` on `pagination` is false. A cursor list with `rowCount: null` uses the total its URL already carries. `goToPrevious()` and `goToNext()` now do nothing when `hasPrevious` or `hasNext` is false, and `onPageChange(NaN)` goes to page 1. See the [useListControls docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-controls.md).
