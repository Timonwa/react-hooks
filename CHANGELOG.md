# @timonwa/react-hooks

## 0.2.0

### Minor Changes

- [#4](https://github.com/Timonwa/react-hooks/pull/4) [`6d4700c`](https://github.com/Timonwa/react-hooks/commit/6d4700c35653f2d3ab9f113ca51aaab5d236b72c) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `useActiveSection`, `useInView`, `useStoredState`, `useEscapeKey`, `usePollWhileVisible`, `useBeforeUnload` and `useCanShareNatively`, and a new `@timonwa/react-hooks/next` entry with `useCursorListParams` (cursor-paged backends such as Firestore), `usePagedListParams` (page-numbered or offset backends) and `usePanelParam` for URL list state and panels in the Next.js App Router. `@timonwa/react-hooks/next/server` exports `parseCursorListParams`, `parsePagedListParams` and the query builders for Server Components. `next` is an optional peer dependency, needed only for the `/next` entries.
  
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

## 0.1.2

### Patch Changes

- [`57711e7`](https://github.com/Timonwa/react-hooks/commit/57711e70374f593b72bcdac9c87cf049e5cb12ef) Thanks [@Timonwa](https://github.com/Timonwa)! - `ThemeProvider` now honours its `defaultTheme` prop when no choice is stored. It previously fell back to `"system"` regardless, contradicting the pre-hydration `ThemeScript`, which applied `defaultTheme` correctly — so `<ThemeProvider defaultTheme="dark">` flipped to the OS preference on hydration.

## 0.1.1

### Patch Changes

- [`4a6b535`](https://github.com/Timonwa/react-hooks/commit/4a6b535f9bfa8f159e2c2f6288929ea8d33c08d5) Thanks [@Timonwa](https://github.com/Timonwa)! - `useOverlayDismiss` now traps Tab / Shift+Tab inside the open panel (the WAI-ARIA dialog pattern) and genuinely prefers the `[data-autofocus]` target for initial focus regardless of its DOM position. Full test coverage added across all sixteen hooks.

## 0.1.0

### Minor Changes

- [`fcfa949`](https://github.com/Timonwa/react-hooks/commit/fcfa9492b02411982dd420eb6347261e2dc2bab3) Thanks [@Timonwa](https://github.com/Timonwa)! - Initial release — sixteen typed client-side hooks: `ThemeProvider`/`useTheme`/`ThemeScript` (class or `data-theme` attribute, configurable storage key, flash-free pre-hydration script), `useMediaQuery`, `usePrefersReducedMotion`, `useDebouncedValue`, `useClickOutside`, `useOverlayDismiss`, `useMountTransition`, `useCopyFeedback`, `useCookieConsent` (caller-defined categories, CMP-agnostic via adapters, vanilla-cookieconsent adapter included), `useCountdown`, `useFormErrorScroll`, `useObjectUrl`, `useObjectUrlMap` (leak-free — revokes from a ref on unmount), `usePageTitle`, `useScrollIntoView` (configurable `block`/`behavior`/`offset`, reduced-motion aware), and `useVisibilityChange`. Ships ESM + CJS with a `"use client"` banner.
