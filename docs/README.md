# Hooks

[← Back to the README](../README.md)

Every hook in `@timonwa/react-hooks`, grouped by what it's for. Each name opens the hook's page, with its signature, options and defaults, behaviour, accessibility notes and examples.

## Theming and appearance

Hooks for the theme and the user's display preferences:

| Hook | What it does |
| --- | --- |
| [`ThemeProvider` / `useTheme` / `ThemeScript`](theming/theme-provider.md) | Light/dark/system theme with persistence and no flash of the wrong theme |
| [`useMediaQuery`](theming/use-media-query.md) | Live media-query matching, SSR-safe |
| [`usePrefersReducedMotion`](theming/use-prefers-reduced-motion.md) | The user's reduced-motion preference, live |

## Overlays and transitions

Hooks for dismissing and animating overlays:

| Hook | What it does |
| --- | --- |
| [`useClickOutside`](overlays/use-click-outside.md) | Dismissal for non-modal floating UI (dropdowns, popovers, tooltips) |
| [`useEscapeKey`](overlays/use-escape-key.md) | Escape-to-close for non-modal floating UI — the keyboard half of `useClickOutside` |
| [`useMountTransition`](overlays/use-mount-transition.md) | Enter/exit CSS transitions for anything that mounts and unmounts |
| [`useOverlayDismiss`](overlays/use-overlay-dismiss.md) | The modal shell — Escape, scroll lock, and focus handling for dialogs, drawers, sheets, palettes |
| [`useReturnFocus`](overlays/use-return-focus.md) | Puts focus back on whatever opened a popup when it closes |

## Timing

Hooks that run on a clock:

| Hook | What it does |
| --- | --- |
| [`useCountdown`](timing/use-countdown.md) | Ticks from N seconds down to 0, with an `M:SS` label |
| [`useDebouncedValue`](timing/use-debounced-value.md) | Debounced copy of a fast-changing value |
| [`usePollWhileVisible`](timing/use-poll-while-visible.md) | Runs a callback on an interval, only while the tab is visible |
| [`useTimeout`](timing/use-timeout.md) | Runs a callback once after a delay, with `null` to hold it off |

## Viewport

Hooks that track what's on screen:

| Hook | What it does |
| --- | --- |
| [`useActiveSection`](viewport/use-active-section.md) | The id of the section being read, for a table of contents or in-page nav |
| [`useInView`](viewport/use-in-view.md) | Whether an element is on screen, and whether it has been scrolled past |

## Forms and scrolling

Hooks for scrolling to content and moving focus to it:

| Hook | What it does |
| --- | --- |
| [`useFormErrorScroll`](forms/use-form-error-scroll.md) | On invalid submit, scrolls the form into view and moves focus to the error summary or first invalid field |
| [`useScrollIntoView`](forms/use-scroll-into-view.md) | Scrolls an element into view smoothly, with its position, behaviour and offset configurable |

## Files and clipboard

Hooks for files and the clipboard:

| Hook | What it does |
| --- | --- |
| [`useCopyFeedback`](files/use-copy-feedback.md) | Clipboard write plus the transient "Copied" state |
| [`useObjectUrl`](files/use-object-url.md) | Object URL for a single Blob/File, revoked on cleanup |
| [`useObjectUrlMap`](files/use-object-url-map.md) | Object URLs for a dynamic list, created and revoked as items come and go |

## Page and browser state

Hooks for the page, the tab and stored state:

| Hook | What it does |
| --- | --- |
| [`useBeforeUnload`](browser/use-before-unload.md) | Asks the browser to confirm before the page is reloaded or closed |
| [`useCanShareNatively`](browser/use-can-share-natively.md) | Whether to offer the device's own share sheet |
| [`useCookieConsent`](browser/use-cookie-consent.md) | Reactive cookie-consent state for any consent platform, via adapters |
| [`useIsClient`](browser/use-is-client.md) | Whether the component is rendering in the browser yet, without a hydration mismatch |
| [`usePageTitle`](browser/use-page-title.md) | Page-declared titles rendered by a shared header (the Linear/Notion pattern) |
| [`useStoredState`](browser/use-stored-state.md) | `useState` persisted to localStorage or sessionStorage, hydration-safe and synced across tabs |
| [`useVisibilityChange`](browser/use-visibility-change.md) | Callbacks when the tab is hidden or becomes visible again |

## Next.js App Router

These hooks use `next/navigation`, so they need the App Router and Next.js 15.1 or later. Keeping state in the URL means refresh, Back, and open-in-new-tab all land on the same view, and a Server Component can read the same state from its `searchParams` prop.

Import them from their own entries:

```ts
import { useCursorListParams, useListControls, usePagedListParams, usePanelParam } from "@timonwa/react-hooks/next";
import { getFirstSearchParam, parseCursorListParams, parsePagedListParams } from "@timonwa/react-hooks/next/server";
```

The hooks and server helpers:

| Export | What it does |
| --- | --- |
| [`useCursorListParams`](next/list-params.md#usecursorlistparams) | List state in the URL for backends that page by cursor (Firestore) |
| [`usePagedListParams`](next/list-params.md#usepagedlistparams) | List state in the URL for backends that page by number or offset |
| [`useListControls`](next/list-controls.md) | A table's search box, filters, filter chips, sorting, paging and empty states, from one list state |
| [`usePanelParam`](next/use-panel-param.md) | A drawer or dialog whose open state is a search param |
| [`getErrorBoundaryDetail`](next/error-boundary-detail.md) | What an error page shows: the message in development, a reference code in production |
| [`getFirstSearchParam` / `formatSearchParamsQuery`](next/search-params.md) | Read one value from a page's `searchParams`, or turn them back into a query string for a redirect |
| [Server helpers](next/list-params.md#server-helpers) | The list parsers for Server Components, the API query builders, the page range and sortable columns |
