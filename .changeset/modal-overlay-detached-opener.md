---
"@timonwa/react-hooks": patch
---

`useModalOverlay` returns focus on close only to an opener that's still on the page. An opener removed while the overlay was open no longer gets a focus call. See the [useModalOverlay docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-modal-overlay.md).
