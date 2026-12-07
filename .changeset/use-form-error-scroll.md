---
"@timonwa/react-hooks": minor
---

On a long form without an error summary, `useFormErrorScroll` now scrolls the first invalid field into view before focusing it. Before, it scrolled to the top of the form and could focus a field that was still off screen.

**Renamed**: the `focus` option is now `shouldFocus`; rename it where you pass it. The types are exported as `UseFormErrorScrollOptions` and `UseFormErrorScrollResult`.

See the [useFormErrorScroll docs](https://github.com/Timonwa/react-hooks/blob/main/docs/forms/use-form-error-scroll.md).
