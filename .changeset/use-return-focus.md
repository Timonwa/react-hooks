---
"@timonwa/react-hooks": minor
---

Add `useReturnFocus`, which puts focus back on whatever opened a popup, such as a menu's trigger button, when the popup closes. It only moves focus when focus was lost: left on the page body or inside the closed popup. If the user clicked or tabbed somewhere else, focus stays there.

See the [useReturnFocus docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-return-focus.md).
