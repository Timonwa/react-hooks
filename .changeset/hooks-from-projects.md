---
"@timonwa/react-hooks": minor
---

Add `useActiveSection`, `useInView`, `useStoredState`, `useEscapeKey`, `usePollWhileVisible`, `useBeforeUnload` and `useCanShareNatively`, and a new `@timonwa/react-hooks/next` entry with `useCursorListParams` (cursor-paged backends such as Firestore), `usePagedListParams` (page-numbered or offset backends) and `usePanelParam` for URL list state and panels in the Next.js App Router. `@timonwa/react-hooks/next/server` exports `parseCursorListParams`, `parsePagedListParams` and the query builders for Server Components. `next` is an optional peer dependency, needed only for the `/next` entries.

`useOverlayDismiss` now shares an Escape stack with `useEscapeKey`, so Escape closes only the topmost open layer (a menu inside a dialog closes before the dialog), and with dialogs stacked only the topmost one traps Tab.

Existing hooks, reviewed for accessibility and current practice:

- `useMountTransition` no longer leaves a closed element mounted when no `transitionend` fires: it unmounts at once under reduced motion, falls back to `exitTimeoutMs`, and waits for the last of several transitioning properties.
- `useFormErrorScroll` moves focus to a `[data-error-summary]` element or the first `[aria-invalid="true"]` field after scrolling; pass `focus: false` to opt out.
- `useClickOutside` also dismisses when focus moves outside (`dismissOnFocusOutside`, default true), and does nothing while no ref is attached.
- `useCountdown` is measured against the clock, so it stays right in background tabs.
- `ThemeProvider` sets `color-scheme` on `<html>`, follows changes from other tabs, memoises its context value, and accepts a CSP `nonce` (as does `ThemeScript`).
- `useMediaQuery` reads `false` instead of throwing where `matchMedia` is missing.
- `useScrollIntoView` restores the element's own `scroll-margin` after scrolling.

Each hook now has its own page under `docs/`, indexed by `docs/README.md`, and the pages ship in the package so editors and coding agents can read them from `node_modules`.
