# @timonwa/react-hooks

## 0.4.0

### Minor Changes

- [#8](https://github.com/Timonwa/react-hooks/pull/8) [`d871eb2`](https://github.com/Timonwa/react-hooks/commit/d871eb2f6c23d4e95d364ba2228039855268f8d6) Thanks [@Timonwa](https://github.com/Timonwa)! - Requires Node 24 or later; it was Node 20, which reached end of life in April 2026. Move a project still on Node 20 or 22 to Node 24 or later before you upgrade. Node 24 is supported until April 2028. The hooks themselves work as before.

## 0.3.0

### Minor Changes

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `getErrorBoundaryDetail` to `@timonwa/react-hooks/next`, which picks the one detail a Next.js error page can safely show. It returns the error's message in development and the digest of a server error in production, which matches your server logs. It returns nothing for a client error in production, whose message could be raw technical text. It accepts any thrown value, not only an `Error`.
  
  See the [getErrorBoundaryDetail docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/error-boundary-detail.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - New list helpers on `@timonwa/react-hooks/next` and `@timonwa/react-hooks/next/server`:
  
  - `getFilterValues(filters, key)` reads a multi-choice filter's values as an array.
  - `markSortableColumns(columns, sortFields)` marks each column the API can sort by with `isSortable`, so a header never offers a sort the API would refuse.
  - `FILTER_VALUE_SEPARATOR` is the comma between a multi-choice filter's values.
  
  **Renamed**: `getListPageRange` now takes `{ total, pageCount }` instead of `{ total, totalPages }`; rename `totalPages` where you call it. `ListPageRangeCounts`, `ListFilters` and `ListParamDefaults` are exported.
  
  See the [list server helpers docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md#server-helpers).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - New in `useCursorListParams` and `usePagedListParams`:
  
  - `setFilterValues(key, values)` sets a multi-choice filter, written as one param with its values joined by a comma: `?status=active,paused`. Option values must not contain a comma.
  - `clearFilters()` clears the search and returns every filter to its default in one history entry, keeping the sort and page size.
  - Both hooks are generic over the filter keys. Pass `filterKeys` as an inline array, and a typo such as `setFilter("stauts", "live")` fails to compile.
  - The result includes `filterSettings`, which `useListControls` reads.
  
  **Renamed**: `UseCursorListParamsConfig`, `UsePagedListParamsConfig`, `ListParamConfig` and `HistoryMode` are now `UseCursorListParamsOptions`, `UsePagedListParamsOptions`, `ListParamOptions` and `ListHistoryMode`; update the type imports. The result types are exported as `UseCursorListParamsResult` and `UsePagedListParamsResult`.
  
  See the [useCursorListParams and usePagedListParams docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Renamed**: cursor list params now name the cursor's direction `direction` instead of `dir`. Replace `params.dir` with `params.direction`. The URL and the API query keep their `dir` key, so existing links and your API don't change. `getListPageRange` takes `direction` too.
  
  See the [list params docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Behavior change** in `useCursorListParams`, `usePagedListParams` and the server parsers, for lists that pass `filterDefaults`:
  
  - A filter's default is now filled in while the URL has no value for it. `params.filters` and `queryString` carry it, so the API gets the filter the page shows. Before, both left it out, so the API filtered nothing unless it applied the same default itself.
  - Choosing "all" on such a filter still writes `?status=all` to the URL, but parsing now drops it. The API gets no `status` param, where before it received `status=all`.
  
  If your API or your own code already added the default when `params.filters` lacked it, remove that. If it read `"all"` from `params.filters`, check for the key's absence instead.
  
  `filterDefaults` and `noFilterValue` are now options of the parsers too, as part of `ListParamOptions`. Pass the same values to `parseCursorListParams` or `parsePagedListParams` as to the hook, so the server and the browser read the URL the same way.
  
  See the [filters section of the list hooks docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md#filters).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Hooks that take an options object, or return several values in an object, now all export named types for them. You no longer need `Parameters<typeof useClickOutside>` to type a wrapper. The new types include `UseClickOutsideOptions`, `UseEscapeKeyOptions`, `UseActiveSectionOptions`, `UseInViewResult`, `UseVisibilityChangeOptions`, `UsePageTitleResult` and `PageTitleProviderProps`.
  
  Also:
  
  - `useActiveSection` returns the same string literal union as the ids you pass in, rather than `string`.
  - `useDebouncedValue`'s second parameter is named `delayMs`, which says its unit. It's positional, so no change is needed.
  
  See the [hooks index](https://github.com/Timonwa/react-hooks/blob/main/docs/README.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add two helpers for a Next.js page's `searchParams` to `@timonwa/react-hooks/next/server`:
  
  - `getFirstSearchParam(value)` reads one value as a string, taking the first of a repeated key, as the browser does.
  - `formatSearchParamsQuery(searchParams)` turns the params back into a query string, for a redirect that keeps them.
  
  The `SearchParamsRecord` type is exported with them.
  
  See the [getFirstSearchParam and formatSearchParamsQuery docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/search-params.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - `ThemeProvider` and `useTheme` fixes and new type names:
  
  - `resolvedTheme` is right from the first render. With `defaultTheme="dark"` it used to read `"light"` until the page had mounted.
  - `ThemeScript` escapes `<` in `storageKey`, so a storage key can't close the inline `<script>` early.
  - **Renamed**: the theme types drop their `Type` suffix. Replace `ThemeChoiceType`, `ResolvedThemeType` and `ThemeAttributeType` with `ThemeChoice`, `ResolvedTheme` and `ThemeAttribute`.
  - `ThemeProviderProps`, `ThemeScriptProps` and `UseThemeResult` are exported.
  
  See the [ThemeProvider, useTheme and ThemeScript docs](https://github.com/Timonwa/react-hooks/blob/main/docs/theming/theme-provider.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Renamed**: `useClickOutside`'s options are now `onInteractOutside` (was `onClickOutside`; it also fires when keyboard focus moves outside) and `shouldDismissOnFocusOutside` (was `dismissOnFocusOutside`). Rename them where you call the hook.
  
  See the [useClickOutside docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-click-outside.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - A component that calls `useCookieConsent` after the page has hydrated now reads the consent on its first render, instead of `null` for one render. The result type is exported as `UseCookieConsentResult`.
  
  See the [useCookieConsent docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-cookie-consent.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - `useCopyFeedback` fixes for its "Copied" state:
  
  - Copying again, even the same text, restarts the wait. Before, the first copy's timer cut the second one's "Copied" state short.
  - Unmounting the component cancels the pending reset.
  
  The result type is exported as `UseCopyFeedbackResult`.
  
  See the [useCopyFeedback docs](https://github.com/Timonwa/react-hooks/blob/main/docs/files/use-copy-feedback.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Renamed**: `useCountdown` returns `remainingSeconds` instead of `remaining`, so the name says its unit. Rename it where you read it. The result type is exported as `UseCountdownResult`.
  
  See the [useCountdown docs](https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-countdown.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Escape now closes the right layer when a popup and the modal overlay around it open in the same render: the popup closes first, then the overlay. Before, Escape could close the overlay underneath. This applies to `useEscapeKey` and `useModalOverlay`; no action needed.
  
  See the [useEscapeKey docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-escape-key.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - On a long form without an error summary, `useFormErrorScroll` now scrolls the first invalid field into view before focusing it. Before, it scrolled to the top of the form and could focus a field that was still off screen.
  
  **Renamed**: the `focus` option is now `shouldFocus`; rename it where you pass it. The types are exported as `UseFormErrorScrollOptions` and `UseFormErrorScrollResult`.
  
  See the [useFormErrorScroll docs](https://github.com/Timonwa/react-hooks/blob/main/docs/forms/use-form-error-scroll.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `useIsClient`, which tells whether the component is rendering in the browser yet. It's `false` on the server and while hydrating, then `true`, so content that only works in the browser renders without a hydration mismatch.
  
  See the [useIsClient docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-is-client.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `useListControls` to `@timonwa/react-hooks/next`. Pass it the result of `useCursorListParams` or `usePagedListParams`, and it returns the state and handlers for a table's controls, which your components draw:
  
  - A search box that searches as the user types, after a pause, or when they press Enter.
  - Single-choice and multi-choice filters, and a removable chip for each applied value.
  - A sort menu, and sortable column headers with the right `aria-sort` value.
  - Numbered or cursor paging, a page-size menu and the numbers for a "Showing 11–20 of 41" line.
  - A `status` that tells "no matches for these filters" apart from "nothing here yet".
  
  See the [useListControls docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-controls.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Renamed**: `useOverlayDismiss` is now `useModalOverlay`, a name that says it's for modal overlays: dialogs, drawers and sheets. Update the import and the call.
  
  What else changed:
  
  - While a modal overlay is open, everything outside its panel is now `inert`, so screen readers and clicks can't reach the page behind it. The panel and its ancestors stay usable. If something outside the panel must stay usable while it's open, such as a toast region, render it inside the panel.
  - Tab no longer escapes the panel through hidden elements: hidden inputs, `[hidden]` and `display: none` elements, or content inside a closed `<details>`.
  - Focus now returns to the element that opened the overlay even when a field inside it takes focus with `autoFocus`.
  
  See the [useModalOverlay docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-modal-overlay.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Renamed**: `useMountTransition` returns `isMounted`, `isShown` and `onTransitionEnd` instead of `mounted`, `shown` and `handleTransitionEnd`. Rename them where you destructure the result. Its option and result types are exported as `UseMountTransitionOptions` and `UseMountTransitionResult`.
  
  See the [useMountTransition docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-mount-transition.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - When the blob passed to `useObjectUrl` changes, the hook now returns `null` for that render. Before, it returned the previous blob's URL, which it was about to revoke. Nothing renders with a URL that has stopped working.
  
  See the [useObjectUrl docs](https://github.com/Timonwa/react-hooks/blob/main/docs/files/use-object-url.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - **Behavior change**: `usePanelParam` now tracks the panel's history entry however the panel was opened. A panel opened by a link to its URL, or by another `usePanelParam` instance, now closes with Back like one opened by `open()`. Before, closing it replaced the URL and left a duplicate entry behind. When a list filter or page changes while the panel is open, `close()` now replaces the URL instead of going back. Closing no longer undoes that change.
  
  For row links, use `<Link href={panel.getHref(id)} replace={panel.isOpen}>`, so a link opened while the panel shows another row replaces the entry as `open()` does.
  
  **Renamed**: `hrefFor` is now `getHref`, and the `PanelParam` type is now `UsePanelParamResult`; rename them where you use them.
  
  See the [usePanelParam docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/use-panel-param.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - `usePollWhileVisible` no longer polls in a background tab when `enabled` turns true while the tab is hidden. It waits until the tab is visible, as it always did otherwise.
  
  **Renamed**: the `tickOnVisible` option is now `shouldTickOnVisible`; rename it where you pass it. The options type is exported as `UsePollWhileVisibleOptions`.
  
  See the [usePollWhileVisible docs](https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-poll-while-visible.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `useReturnFocus`, which puts focus back on whatever opened a popup, such as a menu's trigger button, when the popup closes. It only moves focus when focus was lost: left on the page body or inside the closed popup. If the user clicked or tabbed somewhere else, focus stays there.
  
  See the [useReturnFocus docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-return-focus.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - When the user prefers reduced motion, `useScrollIntoView` now jumps to the element instantly, even on a page whose CSS sets `scroll-behavior: smooth`. Before, that CSS made it scroll smoothly anyway. The types are exported as `UseScrollIntoViewOptions` and `UseScrollIntoViewResult`.
  
  The `ref` that `useScrollIntoView` and `useFormErrorScroll` return can now be passed to a JSX `ref` in apps on React 18's types, where it was rejected before. Its type, `ElementRefObject<T>`, matches whichever React version the app has installed.
  
  See the [useScrollIntoView docs](https://github.com/Timonwa/react-hooks/blob/main/docs/forms/use-scroll-into-view.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - `useStoredState` changes:
  
  - Add a `parse` option that checks the stored JSON and returns it typed. Throw from it to use the fallback when the stored value is the wrong shape.
  - A component that mounts after the page has hydrated now shows the stored value on its first render. Before, it showed the fallback for one render.
  - Its types are exported as `UseStoredStateOptions` and `UseStoredStateResult`.
  
  Don't keep tokens or personal data in it: any script on the page can read Web Storage.
  
  See the [useStoredState docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-stored-state.md).

- [#6](https://github.com/Timonwa/react-hooks/pull/6) [`ec14f63`](https://github.com/Timonwa/react-hooks/commit/ec14f631c6e8092348fe20c29e02b16f77fe2cd8) Thanks [@Timonwa](https://github.com/Timonwa)! - Add `useTimeout`, which runs a callback once after a delay. Pass `null` as the delay to hold it off, and call the `cancel` function it returns to stop it early. Delays longer than the browser's timer limit, about 24.8 days, still fire on time.
  
  See the [useTimeout docs](https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-timeout.md).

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
