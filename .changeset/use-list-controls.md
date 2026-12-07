---
"@timonwa/react-hooks": minor
---

Add `useListControls` to `@timonwa/react-hooks/next`. Pass it the result of `useCursorListParams` or `usePagedListParams`, and it returns the state and handlers for a table's controls, which your components draw:

- A search box that searches as the user types, after a pause, or when they press Enter.
- Single-choice and multi-choice filters, and a removable chip for each applied value.
- A sort menu, and sortable column headers with the right `aria-sort` value.
- Numbered or cursor paging, a page-size menu and the numbers for a "Showing 11–20 of 41" line.
- A `status` that tells "no matches for these filters" apart from "nothing here yet".

See the [useListControls docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-controls.md).
