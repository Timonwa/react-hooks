---
"@timonwa/react-hooks": minor
---

**Renamed**: `useOverlayDismiss` is now `useModalOverlay`, a name that says it's for modal overlays: dialogs, drawers and sheets. Update the import and the call.

What else changed:

- While a modal overlay is open, everything outside its panel is now `inert`, so screen readers and clicks can't reach the page behind it. The panel and its ancestors stay usable. If something outside the panel must stay usable while it's open, such as a toast region, render it inside the panel.
- Tab no longer escapes the panel through hidden elements: hidden inputs, `[hidden]` and `display: none` elements, or content inside a closed `<details>`.
- Focus now returns to the element that opened the overlay even when a field inside it takes focus with `autoFocus`.

See the [useModalOverlay docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-modal-overlay.md).
