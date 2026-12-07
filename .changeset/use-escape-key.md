---
"@timonwa/react-hooks": minor
---

Escape now closes the right layer when a popup and the modal overlay around it open in the same render: the popup closes first, then the overlay. Before, Escape could close the overlay underneath. This applies to `useEscapeKey` and `useModalOverlay`; no action needed.

See the [useEscapeKey docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-escape-key.md).
