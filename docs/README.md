# Hooks

[← Back to the README](../README.md)

Every hook and helper in `@timonwa/react-hooks`, grouped by what it's for. Each name opens its page, with the signature, options and defaults, behavior, accessibility notes and an example.

A hook that takes an options object, or returns several values in an object, exports named types for them, such as `UseInViewOptions` and `UseInViewResult`.

## Theming and appearance

Hooks for the theme and the user's display preferences:

| Hook                                                                      | What it does                                                                  |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [`ThemeProvider` / `useTheme` / `ThemeScript`](theming/theme-provider.md) | Light, dark and system themes, persisted, with no flash of the wrong theme    |
| [`useMediaQuery`](theming/use-media-query.md)                             | Whether a media query matches, updating live and safe to render on the server |
| [`usePrefersReducedMotion`](theming/use-prefers-reduced-motion.md)        | The user's reduced-motion preference, live                                    |

## Overlays and transitions

Hooks for modal overlays, such as dialogs and drawers, and for popups, such as menus and popovers:

| Hook                                                     | What it does                                                                     |
| -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`useClickOutside`](overlays/use-click-outside.md)       | Dismisses a popup when a press or keyboard focus lands outside it                |
| [`useEscapeKey`](overlays/use-escape-key.md)             | Escape-to-close for popups, closing only the topmost open layer                  |
| [`useModalOverlay`](overlays/use-modal-overlay.md)       | Escape, scroll lock, an inert page behind and focus handling for a modal overlay |
| [`useMountTransition`](overlays/use-mount-transition.md) | Enter and exit CSS transitions for anything that mounts and unmounts             |
| [`useReturnFocus`](overlays/use-return-focus.md)         | Puts focus back on whatever opened a popup when the popup closes                 |

## Timing

Hooks that run on a clock:

| Hook                                                      | What it does                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------- |
| [`useCountdown`](timing/use-countdown.md)                 | Ticks from N seconds down to 0, with an `M:SS` label                |
| [`useDebouncedValue`](timing/use-debounced-value.md)      | A copy of a fast-changing value that updates once it stops changing |
| [`usePollWhileVisible`](timing/use-poll-while-visible.md) | Runs a callback on an interval, only while the tab is visible       |
| [`useTimeout`](timing/use-timeout.md)                     | Runs a callback once after a delay, with `null` to hold it off      |

## Viewport

Hooks that track what's on screen:

| Hook                                                 | What it does                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`useActiveSection`](viewport/use-active-section.md) | The id of the section being read, for a table of contents or in-page navigation |
| [`useInView`](viewport/use-in-view.md)               | Whether an element is on screen, and whether it has been scrolled past          |

## Forms and scrolling

Hooks for scrolling to content and moving focus to it:

| Hook                                                   | What it does                                                                                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| [`useFormErrorScroll`](forms/use-form-error-scroll.md) | On an invalid submit, scrolls to the errors and moves focus to the error summary or first invalid field |
| [`useScrollIntoView`](forms/use-scroll-into-view.md)   | Scrolls an element into view on demand, with its position, behavior and offset configurable             |

## Files and clipboard

Hooks for files and the clipboard:

| Hook                                             | What it does                                                                       |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| [`useCopyFeedback`](files/use-copy-feedback.md)  | A clipboard write plus the short-lived "Copied" state                              |
| [`useObjectUrl`](files/use-object-url.md)        | An object URL for one Blob or File, revoked when it's no longer needed             |
| [`useObjectUrlMap`](files/use-object-url-map.md) | Object URLs for a changing list of files, created and revoked as items come and go |

## Page and browser state

Hooks for the page, the tab and stored state:

| Hook                                                       | What it does                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [`useBeforeUnload`](browser/use-before-unload.md)          | Asks the browser to confirm before the user reloads, closes or leaves the page             |
| [`useCanShareNatively`](browser/use-can-share-natively.md) | Whether to offer the device's own share sheet                                              |
| [`useCookieConsent`](browser/use-cookie-consent.md)        | Live cookie-consent state for any consent platform, through a small adapter                |
| [`useIsClient`](browser/use-is-client.md)                  | Whether the component is rendering in the browser yet, without a hydration mismatch        |
| [`usePageTitle`](browser/use-page-title.md)                | A title the page declares and a shared header displays; not the document's `<title>`       |
| [`useStoredState`](browser/use-stored-state.md)            | `useState` persisted to localStorage or sessionStorage, in step across components and tabs |
| [`useVisibilityChange`](browser/use-visibility-change.md)  | Callbacks for when the user switches away from the tab and back                            |

## Next.js App Router

These need Next.js 15.1 or later with the App Router. Import the hooks from `@timonwa/react-hooks/next` and the server helpers from `@timonwa/react-hooks/next/server`:

| Export                                                                     | What it does                                                                                        |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`useCursorListParams`](next/list-params.md#usecursorlistparams)           | A list's state in the URL, for an API that pages by cursor, such as Firestore                       |
| [`usePagedListParams`](next/list-params.md#usepagedlistparams)             | A list's state in the URL, for an API that pages by number or offset                                |
| [`useListControls`](next/list-controls.md)                                 | A table's search, filters, filter chips, sorting, paging and empty states, from one list            |
| [`usePanelParam`](next/use-panel-param.md)                                 | A drawer or dialog whose open state is a search param                                               |
| [List server helpers](next/list-params.md#server-helpers)                  | The list parsers for Server Components, the API query builders, the page range and sortable columns |
| [`getErrorBoundaryDetail`](next/error-boundary-detail.md)                  | What an error page can show: the message in development, a reference code in production             |
| [`getFirstSearchParam` / `formatSearchParamsQuery`](next/search-params.md) | One value from a page's `searchParams`, or the params as a query string for a redirect              |
