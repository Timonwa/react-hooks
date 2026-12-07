---
"@timonwa/react-hooks": minor
---

Add `useActiveSection`, `useInView`, `useStoredState`, `useEscapeKey`, `usePollWhileVisible`, `useBeforeUnload` and `useCanShareNatively`, and a new `@timonwa/react-hooks/next` entry with `useCursorListParams` (cursor-paged backends such as Firestore), `usePagedListParams` (page-numbered or offset backends) and `usePanelParam` for URL list state and panels in the Next.js App Router. `@timonwa/react-hooks/next/server` exports `parseCursorListParams`, `parsePagedListParams` and the query builders for Server Components. `next` is an optional peer dependency, needed only for the `/next` entries.

`useOverlayDismiss` now shares an Escape stack with `useEscapeKey`, so Escape closes only the topmost open layer (a menu inside a dialog closes before the dialog), and with dialogs stacked only the topmost one traps Tab.
