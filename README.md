# @timonwa/react-hooks

Typed React hooks I reuse across my projects — theming with flash-free dark mode, media queries, stored state, scroll-spy and in-view detection, overlay dismissal, polling, countdowns, object URLs that never leak, cookie consent, and page titles — plus Next.js App Router hooks for list state (cursor or page-numbered) and panels kept in the URL. It's built for my own apps first and published openly; you're welcome to use it.

The main entry is client-side and framework-agnostic: nothing in `@timonwa/react-hooks` assumes Next.js, a router, a CSS library, or any state library. The Next.js hooks live on their own entry, [`@timonwa/react-hooks/next`](#nextjs-app-router), so the main entry never pulls `next` in.

[![npm](https://img.shields.io/npm/v/@timonwa/react-hooks)](https://www.npmjs.com/package/@timonwa/react-hooks)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-timonwa-FFDD00?logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/timonwa)

Ships ESM and CJS with type declarations and a `"use client"` banner, so React Server Component frameworks (Next.js App Router, etc.) get a clear client-boundary error instead of a cryptic hooks crash.

## Quickstart

```bash
npm install @timonwa/react-hooks
# or: pnpm add @timonwa/react-hooks · yarn add @timonwa/react-hooks
```

Requires React 18 or 19. The `/next` entry also needs Next.js 15.1 or later; `next` is an optional peer dependency, so projects that don't use that entry don't need it.

```tsx
import { useDebouncedValue } from "@timonwa/react-hooks";

function Search() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  // fire the request off debouncedQuery, not query
}
```

## Theming and appearance

| Hook | What it does |
| --- | --- |
| [`ThemeProvider` / `useTheme` / `ThemeScript`](#theming) | Light/dark/system theme with persistence and no flash of the wrong theme |
| [`useMediaQuery`](#usemediaquery) | Live media-query matching, SSR-safe |
| [`usePrefersReducedMotion`](#useprefersreducedmotion) | The user's reduced-motion preference, live |

### Theming

```ts
ThemeProvider(props: { children; storageKey?; defaultTheme?; attribute?; nonce? })
useTheme(): { theme; resolvedTheme; setTheme }
ThemeScript(props: { storageKey?; defaultTheme?; attribute?; nonce? })
```

Light/dark/system theme management for any React app. The user's choice persists in `localStorage`, `"system"` follows the OS `prefers-color-scheme` live, and the resolved theme is written to `<html>` as either a `.dark` class or a `data-theme` attribute — your stylesheets key off whichever you pick. The provider inlines a tiny pre-hydration script that applies the stored theme before first paint, so SSR'd pages never flash the wrong theme. It also sets `color-scheme` on `<html>`, so native scrollbars, form controls and date pickers match the theme instead of staying light, and a choice made in another tab applies in this one.

**`ThemeProvider` props**

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `storageKey` | `string` | `"theme"` | localStorage key the choice persists under |
| `defaultTheme` | `"light" \| "dark" \| "system"` | `"system"` | Theme used before a stored choice exists |
| `attribute` | `"class" \| "data-theme"` | `"class"` | Write a `.dark` class or a `data-theme="light" \| "dark"` attribute to `<html>` |
| `nonce` | `string` | — | Your CSP nonce, so a strict Content-Security-Policy lets the inline pre-paint script run |

**`useTheme()` returns**

- `theme` — the user's choice: `"light" | "dark" | "system"`.
- `resolvedTheme` — what is actually applied right now: `"light" | "dark"` (system resolved to one of the two).
- `setTheme(next)` — persists and applies a new choice.

```tsx
import { ThemeProvider, useTheme } from "@timonwa/react-hooks";

// 1. Wrap the app once (root layout / App component). Add suppressHydrationWarning
// to <html> — the pre-hydration script mutates it before React hydrates.
<html lang="en" suppressHydrationWarning>
  <body>
    <ThemeProvider>{children}</ThemeProvider>
  </body>
</html>;

// 2. Consume anywhere below the provider.
function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <select value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")}>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
      <option value="system">System</option>
    </select>
  );
}
```

**Wiring your CSS.** The provider only toggles a class/attribute on `<html>`; any styling approach that can select on it works:

```css
/* Tailwind CSS v4 — manual dark mode, class strategy (attribute="class", the default) */
@custom-variant dark (&:where(.dark, .dark *));

/* Tailwind CSS v4 — data-attribute strategy (attribute="data-theme") */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* Plain CSS variables */
:root { --bg: white; --fg: black; }
.dark { --bg: black; --fg: white; }            /* attribute="class" */
[data-theme="dark"] { --bg: black; --fg: white; } /* attribute="data-theme" */
```

**`ThemeScript`** is rendered by the provider automatically, so you normally never touch it. Export it yourself only when the provider mounts too late to beat first paint (e.g. it's lazy-loaded): place `<ThemeScript />` in `<head>` with the same `storageKey` / `defaultTheme` / `attribute` values as your provider. Running both is harmless — the script is idempotent.

### useMediaQuery

```ts
useMediaQuery(query: string): boolean
```

Whether a media query currently matches, updating live via `matchMedia` — for branching rendering or behaviour on a breakpoint (or any media feature) in JS, which CSS alone cannot do. SSR-safe: the server snapshot is `false`, so first paint matches hydration; the real value applies right after. It also reads `false` rather than throwing where `matchMedia` doesn't exist, such as jsdom in your component tests.

```tsx
const isDesktop = useMediaQuery("(min-width: 960px)");
return isDesktop ? <SidebarLayout /> : <BottomTabsLayout />;
```

### usePrefersReducedMotion

```ts
usePrefersReducedMotion(): boolean
```

Whether the user prefers reduced motion. A CSS `@media (prefers-reduced-motion)` catch-all covers declarative animation, but JS-driven motion — `scrollIntoView({ behavior: "smooth" })`, canvas, spring libraries — bypasses CSS and must be gated in code (WCAG 2.3.3). SSR-safe: `false` on the server, corrected on the client.

```tsx
const skipAnimation = usePrefersReducedMotion();
element.scrollIntoView({ behavior: skipAnimation ? "auto" : "smooth" });
```

## Overlays and transitions

| Hook | What it does |
| --- | --- |
| [`useClickOutside`](#useclickoutside) | Dismissal for non-modal floating UI (dropdowns, popovers, tooltips) |
| [`useEscapeKey`](#useescapekey) | Escape-to-close for non-modal floating UI — the keyboard half of `useClickOutside` |
| [`useMountTransition`](#usemounttransition) | Enter/exit CSS transitions for anything that mounts and unmounts |
| [`useOverlayDismiss`](#useoverlaydismiss) | The modal shell — Escape, scroll lock, and focus handling for dialogs, drawers, sheets, palettes |

### useClickOutside

```ts
useClickOutside(options: {
  refs: RefObject<HTMLElement | null> | RefObject<HTMLElement | null>[] | Record<string, RefObject<HTMLElement | null>>;
  onClickOutside: () => void;
  enabled?: boolean;               // default: true
  dismissOnFocusOutside?: boolean; // default: true
}): void
```

Fires `onClickOutside` when a pointer press (mouse, touch, or pen — one `pointerdown` listener covers all three) or keyboard focus lands outside the given ref(s). Accepts a single ref, an array, or a record of refs — the callback fires only when the press or focus is outside **all** of them, which is what you want for a menu plus the button that opens it. Nothing fires while none of the refs is attached yet.

Dismissing when focus leaves means Tabbing out of a dropdown closes it, rather than leaving it open behind the keyboard user's focus — the WAI-ARIA expectation for non-modal popups. Turn it off with `dismissOnFocusOutside: false` for a popup that should stay open while focus is elsewhere. Pair it with [`useEscapeKey`](#useescapekey) for the Escape half of dismissal.

**When to use it:** this is the dismissal mechanism for *non-modal* floating UI — dropdowns, popovers, tooltips, comboboxes, inline pickers — anything that floats over a page that stays interactive behind it. For *modal* surfaces (dialogs, drawers, bottom sheets), use [`useOverlayDismiss`](#useoverlaydismiss) instead and handle clicks on the backdrop itself.

```tsx
const menuRef = useRef<HTMLDivElement>(null);
const buttonRef = useRef<HTMLButtonElement>(null);

useClickOutside({
  refs: [menuRef, buttonRef],
  enabled: isOpen, // no listener at all while closed
  onClickOutside: () => setIsOpen(false),
});
```

### useEscapeKey

```ts
useEscapeKey(options: {
  onEscape: () => void;
  enabled?: boolean; // default: true
}): void
```

Calls `onEscape` when Escape is pressed. It's the keyboard half of dismissing non-modal floating UI, so pair it with [`useClickOutside`](#useclickoutside) for the pointer half. Modal surfaces get Escape from [`useOverlayDismiss`](#useoverlaydismiss) and don't need this.

Open layers form a stack shared with `useOverlayDismiss`: only the one opened last responds, so Escape in a menu inside a dialog closes the menu, and the next press closes the dialog (the WAI-ARIA behaviour). An Escape that something inside already handled (`event.preventDefault()`, as a combobox clearing its input does) or one pressed mid-IME-composition is left alone.

**Accessibility.** When a popup closes by keyboard, move focus back to the control that opened it, or keyboard users are dropped at the top of the page — do it in `onEscape`, as below. The trigger should also carry `aria-expanded` and `aria-controls`.

```tsx
useClickOutside({ refs: [menuRef, buttonRef], enabled: isOpen, onClickOutside: close });
useEscapeKey({
  enabled: isOpen,
  onEscape: () => {
    close();
    buttonRef.current?.focus();
  },
});
```

### useMountTransition

```ts
useMountTransition(open: boolean, options?: { exitTimeoutMs?: number /* default: 1000 */ }): {
  mounted: boolean;   // whether to render the element at all
  shown: boolean;     // whether to apply the open-position classes
  handleTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
}
```

Drives an enter/exit CSS transition for a component that mounts and unmounts with `open`. Render while `mounted`, style off `shown`, and wire `handleTransitionEnd` to the transitioning element so it unmounts only after its exit transition finishes. Transitions bubbling up from children are ignored, and when several of the element's own properties transition on different durations, it waits for the last.

The exit can't hang. When the user prefers reduced motion the element unmounts as soon as it closes, since a `motion-reduce:transition-none` element never fires `transitionend`. Otherwise `exitTimeoutMs` unmounts it if the event never arrives (no transition styled, or the element hidden mid-exit), so a closed overlay is never left mounted, invisible, over the page. Set `exitTimeoutMs` above your longest exit transition.

**When to use it:** it's purely presentational, so it fits anything that appears and disappears — toasts, banners, inline expand/collapse, and both modal and non-modal overlays. It composes with the other two: `useMountTransition` handles the animation, [`useOverlayDismiss`](#useoverlaydismiss) or [`useClickOutside`](#useclickoutside) handles the dismissal, depending on whether the surface is modal.

```tsx
function Toast({ open, message }) {
  const { mounted, shown, handleTransitionEnd } = useMountTransition(open);
  if (!mounted) return null;
  return (
    <div
      onTransitionEnd={handleTransitionEnd}
      className={`toast transition-all duration-300 ${shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
    >
      {message}
    </div>
  );
}
```

### useOverlayDismiss

```ts
useOverlayDismiss(options: {
  open: boolean;
  onDismiss: () => void;
  panelRef: RefObject<HTMLElement | null>;
}): void
```

The behaviours every **modal** overlay shares, in one hook: **Escape** calls `onDismiss`, the body is scroll-locked while `open`, and focus management is handled — focus moves into the panel when it opens (preferring an element marked `[data-autofocus]`, else the first focusable element, else the panel itself), **Tab and Shift+Tab cycle within the panel** while it's open (the WAI-ARIA dialog pattern), and focus returns to the previously focused element on close.

Dialogs can stack. Escape goes to the topmost layer only (see [`useEscapeKey`](#useescapekey)), and only the topmost dialog traps Tab, so a confirmation opened over a drawer keeps focus.

**When to use it:** any surface that takes over the page and blocks interaction behind it — dialogs, drawers, bottom sheets, command palettes (⌘K), image lightboxes, full-screen mobile nav. Escape, scroll lock, and focus handling are what make a modal accessible, so none of them are optional.

**When not to:** non-modal floating UI (dropdowns, tooltips, popovers), where the page behind stays interactive — scroll-locking it or moving focus there would be a bug; use [`useClickOutside`](#useclickoutside) for those. Click-outside is deliberately not bundled here either, because modals vary on backdrop-click behaviour (a ⌘K palette dismisses, an unsaved-changes dialog shouldn't) — put that on your own backdrop (see the example). Pair with [`useMountTransition`](#usemounttransition) when the overlay animates in and out.

```tsx
function Drawer({ open, onClose, children }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlayDismiss({ open, onDismiss: onClose, panelRef });

  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div ref={panelRef} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
```

## Timing

| Hook | What it does |
| --- | --- |
| [`useCountdown`](#usecountdown) | Ticks from N seconds down to 0, with an `M:SS` label |
| [`useDebouncedValue`](#usedebouncedvalue) | Debounced copy of a fast-changing value |
| [`usePollWhileVisible`](#usepollwhilevisible) | Runs a callback on an interval, only while the tab is visible |

### useCountdown

```ts
useCountdown(durationSeconds: number): {
  remaining: number;   // seconds left, 0 when idle
  formatted: string;   // "M:SS", e.g. "1:05"
  isActive: boolean;   // remaining > 0
  start: () => void;   // (re)start from durationSeconds
}
```

Counts down once per second from `durationSeconds` to 0. Call `start()` to kick it off (or restart it); it begins idle. It's measured against the clock rather than by counting timer ticks — browsers slow timers in background tabs, so a tick count would still show "Resend in 0:30" long after the wait ended — and a tab coming back re-reads the clock at once.

Don't put `formatted` inside an `aria-live` region: it would be announced every second. Announce the start and the end instead, and keep the button's own label up to date. The classic use is a resend-code cooldown:

```tsx
const { formatted, isActive, start } = useCountdown(60);

<button onClick={() => { resendCode(); start(); }} disabled={isActive}>
  {isActive ? `Resend in ${formatted}` : "Resend code"}
</button>;
```

### useDebouncedValue

```ts
useDebouncedValue<T>(value: T, delay?: number): T // delay default: 300ms
```

Returns a debounced copy of `value` that only updates after `delay` ms have elapsed without `value` changing again — for throttling expensive work driven by fast-changing input, like firing a search request as the user types.

```tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebouncedValue(query, 300);

useEffect(() => {
  if (debouncedQuery) search(debouncedQuery);
}, [debouncedQuery]);
```

### usePollWhileVisible

```ts
usePollWhileVisible(
  onTick: () => unknown,
  intervalMs: number,
  options?: {
    enabled?: boolean;       // default: true
    tickOnVisible?: boolean; // default: false — tick at once when the tab comes back
  },
): void
```

Calls `onTick` every `intervalMs` while the tab is visible, and not at all while it's hidden, since a background tab has nobody to show fresh data to. `onTick` may return a promise: the next wait starts once it settles, so a slow request is never overlapped by the next one. A tick that throws or rejects is reported like any uncaught error (`reportError`) and polling carries on. With `tickOnVisible`, a tab coming back ticks straight away and the wait starts over, so the reader never sits on stale data for a whole interval. A new `onTick` closure each render doesn't restart the clock.

```tsx
const router = useRouter();
usePollWhileVisible(() => router.refresh(), 30_000, { tickOnVisible: true });
```

## Viewport

| Hook | What it does |
| --- | --- |
| [`useActiveSection`](#useactivesection) | The id of the section being read, for a table of contents or in-page nav |
| [`useInView`](#useinview) | Whether an element is on screen, and whether it has been scrolled past |

### useActiveSection

```ts
useActiveSection(
  ids: readonly string[],      // section element ids, in page order
  options?: { offset?: number }, // default: 120 — the reading line, in px from the top
): string | null
```

Returns the id of the last section whose top has scrolled past the reading line, or `null` before the first one reaches it. At the very bottom of the page the last section wins, since a short final section may never reach the line. It listens to scroll (throttled to one read per frame) rather than using `IntersectionObserver`, because a section taller than the screen keeps "intersecting" the whole way through and the highlight would lag. `null` on the server.

```tsx
const activeId = useActiveSection(sections.map((s) => s.id)) ?? sections[0]?.id;

{sections.map((s) => (
  <a key={s.id} href={`#${s.id}`} aria-current={s.id === activeId ? "location" : undefined}>
    {s.title}
  </a>
))}
```

### useInView

```ts
useInView<T extends Element = Element>(options?: {
  rootMargin?: string;           // default: "0px"
  threshold?: number | number[]; // default: 0
  once?: boolean;                // default: false — stop watching after the first sighting
  enabled?: boolean;             // default: true
  targetId?: string;             // watch the element with this id instead of using `ref`
}): { ref: (element: T | null) => void; isInView: boolean; hasScrolledPast: boolean }
```

Watches an element with `IntersectionObserver`. Attach `ref` to the element; it's a callback ref, so an element that mounts later or is swapped out is picked up. For an element rendered by another component, pass its `targetId` instead. `hasScrolledPast` is true when the element is out of view above the viewport, which tells "the reader has gone past the hero" apart from "the reader hasn't reached it yet" — the difference a sticky buy bar needs. Use `once` for reveal-on-scroll animations, and a bottom `rootMargin` to start loading the next page before the reader arrives. Both values are `false` until the first observation. Where `IntersectionObserver` is missing, `isInView` is `true`, so content revealed on scroll is never left hidden.

**Accessibility.** Content that's visually hidden until something scrolls into view must be hidden from assistive tech and the keyboard too — set `inert` (or `aria-hidden` plus `tabIndex={-1}` on its controls) while it's hidden, as below. Gate reveal animations on [`usePrefersReducedMotion`](#useprefersreducedmotion) or a `motion-reduce` style, and never make content reachable only by scrolling: an infinite-scroll sentinel still needs a real "Load more" button for keyboard and switch users.

```tsx
// A sticky bar that appears once the hero has scrolled off the top
const { ref, hasScrolledPast } = useInView<HTMLElement>();
<section ref={ref}>…</section>;
<aside inert={!hasScrolledPast} aria-label="Buy">…</aside>;

// Infinite scroll a screen early, with a button for everyone who doesn't scroll
const { ref, isInView } = useInView<HTMLDivElement>({ rootMargin: "0px 0px 100% 0px" });
useEffect(() => { if (isInView && hasMore) loadMore(); }, [isInView, hasMore, loadMore]);
<div ref={ref}><button onClick={loadMore}>Load more</button></div>;
```

## Forms and scrolling

| Hook | What it does |
| --- | --- |
| [`useFormErrorScroll`](#useformerrorscroll) | Scrolls a form into view and surfaces the first error on invalid submit |
| [`useScrollIntoView`](#usescrollintoview) | Smoothly scrolls a ref'd element into view — position, behaviour, and offset configurable |

### useFormErrorScroll

```ts
useFormErrorScroll<T extends HTMLElement = HTMLElement>(
  onError?: (firstMessage: string | undefined) => void,
  options?: UseScrollIntoViewOptions & { // offset / block / behavior, as in useScrollIntoView
    focus?: boolean; // default: true — move focus to the error summary or first invalid field
  },
): { ref: RefObject<T | null>; scrollIntoView: () => void; onInvalid: (errors: unknown) => void }
```

Scrolls a form back into view and surfaces the first leaf error message when submit-time validation fails. Wire `ref` to the scrollable container (usually the form element itself) and pass `onInvalid` to your form library's invalid-submit callback — it matches the shape of react-hook-form's `handleSubmit(onValid, onInvalid)` second argument, but any nested errors object works. The optional `onError` callback receives the first nested error message — surface it in a top-of-form alert if you have one, otherwise rely on inline field errors becoming visible as the form scrolls. By default the form lands at the top (`block: "start"`); pass scroll options to land it elsewhere. In development builds the raw error tree is also logged, which helps diagnose errors on fields hidden by conditional UI.

**Focus follows the scroll.** Scrolling alone tells keyboard and screen-reader users nothing, so after the scroll, focus moves to the form's error summary — any element marked `data-error-summary`, made focusable for you — or, without one, to the first field with `aria-invalid="true"` (WCAG 3.3.1 and 2.4.3). For that to work, set `aria-invalid` on invalid fields and link each to its message with `aria-describedby`. Pass `focus: false` when your form library already focuses the first invalid field and you don't use a summary.

```tsx
// With a top-of-form alert, which takes focus
const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>(
  (firstMessage) => setFormError(firstMessage ?? "Please fill in all required fields."),
);
return (
  <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>
    {formError && <div role="alert" data-error-summary>{formError}</div>}
    …
  </form>
);

// Without one — just scroll so the inline field errors come into view
const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>();
return <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>…</form>;
```

### useScrollIntoView

```ts
useScrollIntoView<T extends HTMLElement = HTMLElement>(options?: {
  offset?: number;              // default: 24 — breathing room, applied as scroll-margin
  block?: ScrollLogicalPosition; // default: "start" — also "center" | "end" | "nearest"
  behavior?: ScrollBehavior;     // default: "smooth"
}): { ref: RefObject<T | null>; scrollIntoView: () => void }
```

Returns a ref and a function that scrolls the ref'd element into view on demand. `block` decides where it lands: `"start"` (the default) brings it to the top — the form-error case — `"center"` suits highlighting an item mid-list, and `"nearest"` scrolls the minimum distance. The scroll is deferred one animation frame so content rendered in the same update (like an error alert) exists before the browser measures, and `"smooth"` is downgraded to an instant jump when the user prefers reduced motion (WCAG 2.3.3). `offset` is applied as `scroll-margin` only for the call, then the element's own value is put back.

Scrolling doesn't move focus. When you scroll to something the user needs to act on or read, move focus there too (give a non-interactive target `tabIndex={-1}`), or keyboard and screen-reader users stay where they were.

```tsx
const { ref, scrollIntoView } = useScrollIntoView<HTMLFormElement>();
useEffect(() => { if (hasErrors) scrollIntoView(); }, [hasErrors, scrollIntoView]);
return <form ref={ref}>…</form>;

// Centre the active item in a long list instead
const { ref, scrollIntoView } = useScrollIntoView<HTMLLIElement>({ block: "center" });
```

## Files and clipboard

| Hook | What it does |
| --- | --- |
| [`useCopyFeedback`](#usecopyfeedback) | Clipboard write plus the transient "Copied" state |
| [`useObjectUrl`](#useobjecturl) | Object URL for a single Blob/File, revoked on cleanup |
| [`useObjectUrlMap`](#useobjecturlmap) | Object URLs for a dynamic list, created and revoked as items come and go |

### useCopyFeedback

```ts
useCopyFeedback(feedbackMs?: number): { // feedbackMs default: 2000
  copy: (text: string, key?: string) => Promise<boolean>;
  isCopied: (key?: string) => boolean;
  copiedKey: string | null;
}
```

Clipboard write plus the transient "Copied" state every copy button repeats. The state is keyed rather than boolean so a **list** can show feedback on just the row that was copied; callers with a single button ignore the key entirely. `copy` returns whether the write succeeded rather than handling failure itself — the clipboard is blocked in insecure (non-HTTPS) contexts, and each app words that error differently.

Announce the state change to screen readers with an `aria-live` region — the visual label swap alone is silent:

```tsx
// Single button
const { copy, isCopied } = useCopyFeedback();
<button onClick={() => copy(inviteUrl)}>
  <span aria-live="polite">{isCopied() ? "Copied!" : "Copy link"}</span>
</button>;

// List — each row keys its own feedback
const { copy, isCopied } = useCopyFeedback();
{tokens.map((t) => (
  <button key={t.id} onClick={() => copy(t.value, t.id)}>
    {isCopied(t.id) ? "Copied!" : "Copy"}
  </button>
))}
```

### useObjectUrl

```ts
useObjectUrl(blob: Blob | null): string | null
```

Creates an object URL for a Blob/File and revokes it on cleanup to prevent memory leaks — the single-item counterpart of [`useObjectUrlMap`](#useobjecturlmap). The canonical use is previewing a just-picked file before upload.

```tsx
const [file, setFile] = useState<File | null>(null);
const previewUrl = useObjectUrl(file);

<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />;
{previewUrl && <img src={previewUrl} alt="" />}
```

### useObjectUrlMap

```ts
useObjectUrlMap<T>(
  items: T[],
  getId: (item: T) => string,
  getFile: (item: T) => Blob,
): Record<string, string> // id → object URL
```

Maintains a map of object URLs for a **dynamic list** of files — creates a URL when an item first appears, revokes it when the item leaves the list, and revokes everything on unmount. Safe for upload queues and other lists where items are added and removed over time. Pass stable (module-level or memoized) `getId` / `getFile` accessors so the reconciliation effect only re-runs when `items` actually changes.

```tsx
const getId = (item: QueueItem) => item.id;
const getFile = (item: QueueItem) => item.file;

function UploadQueue({ queue }: { queue: QueueItem[] }) {
  const urls = useObjectUrlMap(queue, getId, getFile);
  return queue.map((item) => <img key={item.id} src={urls[item.id]} alt="" />);
}
```

## Page and browser state

| Hook | What it does |
| --- | --- |
| [`useBeforeUnload`](#usebeforeunload) | Asks the browser to confirm before the page is reloaded or closed |
| [`useCanShareNatively`](#usecansharenatively) | Whether to offer the device's own share sheet |
| [`useCookieConsent`](#usecookieconsent) | Reactive cookie-consent state for any consent platform, via adapters |
| [`usePageTitle`](#usepagetitle) | Page-declared titles rendered by a shared header (the Linear/Notion pattern) |
| [`useStoredState`](#usestoredstate) | `useState` persisted to localStorage or sessionStorage, hydration-safe and synced across tabs |
| [`useVisibilityChange`](#usevisibilitychange) | Callbacks when the tab is hidden or becomes visible again |

### useBeforeUnload

```ts
useBeforeUnload(enabled: boolean): void
```

While `enabled`, the browser asks for confirmation before the page is reloaded, closed, or left for another site — for unsaved edits, uploads in flight, or anything shown once that would be lost. Browsers show their own wording; a custom message isn't possible. Navigation inside a client-side router (its links, Back within the app) never fires `beforeunload`, so that needs a router-level guard. Pass `false` as soon as the work is saved: the listener is only attached while enabled, because a standing one keeps some browsers from caching the page for instant Back and Forward.

```tsx
useBeforeUnload(form.formState.isDirty);
```

### useCanShareNatively

```ts
useCanShareNatively(data?: ShareData): boolean
```

Whether to offer the device's own share sheet: true only on a touch device (`pointer: coarse`) whose browser has `navigator.share`. Pass `data` to also check it with `navigator.canShare`, since some browsers reject certain payloads such as files. Desktop browsers that expose the API get `false`, because people there expect a share menu of copy-link and social buttons instead. `false` on the server and first paint, then the real answer.

```tsx
const canShare = useCanShareNatively();
{canShare ? <button onClick={() => navigator.share({ title, url })}>Share</button> : <ShareMenu url={url} />}
```

### useCookieConsent

```ts
useCookieConsent<C extends string>(
  categories: readonly C[],
  adapter?: CookieConsentAdapter, // default: vanilla-cookieconsent adapter
): Record<C, boolean | null>

interface CookieConsentAdapter {
  readCategory(category: string): boolean | null;
  subscribe(onChange: () => void): () => void;
}

createVanillaCookieConsentAdapter(instance?: { acceptedCategory(category: string): boolean }): CookieConsentAdapter
```

Reactive cookie-consent state for any consent-management platform (CMP). You name the categories — they must match the ones your consent banner is configured with — and the hook returns a live, typed record of them. Every category reads `null` until the CMP has initialised (i.e. on first paint, before its script runs), which lets you distinguish "not yet decided" from an explicit rejection.

```tsx
// vanilla-cookieconsent — works out of the box, no adapter needed
const consent = useCookieConsent(["necessary", "analytics", "marketing"]);

useEffect(() => {
  if (consent.analytics) initAnalytics();
}, [consent.analytics]);
```

If you load vanilla-cookieconsent from the CDN/UMD build, the default adapter finds the `window.CookieConsent` global automatically. If you import the ESM build, pass the module in:

```tsx
import * as CookieConsent from "vanilla-cookieconsent";
import { createVanillaCookieConsentAdapter, useCookieConsent } from "@timonwa/react-hooks";

const adapter = createVanillaCookieConsentAdapter(CookieConsent); // module-level: adapters must be stable references
const consent = useCookieConsent(["necessary", "analytics"], adapter);
```

Any other CMP (OneTrust, Cookiebot, your own banner) plugs in with a two-method adapter:

```tsx
const myCmpAdapter: CookieConsentAdapter = {
  readCategory: (category) => myCmp.isAccepted(category), // return null while the CMP hasn't loaded
  subscribe: (onChange) => {
    myCmp.on("change", onChange);
    return () => myCmp.off("change", onChange);
  },
};

const consent = useCookieConsent(["functional", "performance"], myCmpAdapter);
```

Custom adapters must be **stable references** (module-level or memoized) — the subscription re-wires whenever the adapter identity changes. Inline `categories` arrays are fine; the hook keys off their contents, not their identity.

### usePageTitle

```ts
PageTitleProvider(props: { children: ReactNode })
usePageTitle(title?: string): { title: string | null; setTitle: (title: string | null) => void }
```

Shell-rendered page titles — the Linear/Notion pattern where the page declares its title and a shared header displays it. Wrap the layout once with `<PageTitleProvider>`; pages call `usePageTitle("…")` to register their title for as long as they're mounted, and the header/navbar calls `usePageTitle()` with no argument to read it. Titles clear on unmount, so navigating away resets the header automatically.

```tsx
// In the layout, once:
<PageTitleProvider>
  <Header />
  {children}
</PageTitleProvider>;

// In a page:
usePageTitle("Events");

// In the header:
const { title } = usePageTitle();
return <h1>{title ?? "Dashboard"}</h1>;
```

### useStoredState

```ts
useStoredState<T>(
  key: string,
  fallback: T,
  options?: { storage?: "local" | "session" }, // default: "local"
): readonly [value: T, setValue: (next: T | ((previous: T) => T)) => void, isLoaded: boolean]
```

`useState` that survives a refresh, stored as JSON. Storage is read in an effect after mount, so a server-rendered page hydrates with `fallback` and then picks up the stored value; `isLoaded` turns true once that read has happened, for UI that would otherwise flash the fallback (a dismissed notice reappearing for a frame). The setter writes straight to storage, so the fallback is never written over a stored value. Other components using the same key stay in step, in this tab and in other tabs (through the `storage` event). Use `storage: "session"` for state that should end with the tab. A value that isn't valid JSON, or storage that's blocked or full, falls back quietly.

```tsx
const [cart, setCart, isLoaded] = useStoredState<CartItem[]>("cart", []);
setCart((items) => [...items, item]);

const [dismissed, setDismissed, isLoaded] = useStoredState("notice:billing", false, { storage: "session" });
if (!isLoaded || dismissed) return null;
```

### useVisibilityChange

```ts
useVisibilityChange(options: {
  onVisible?: () => void;
  onHidden?: () => void;
  enabled?: boolean; // default: true
}): void
```

Tracks browser tab visibility via the Page Visibility API — refetch on tab focus instead of polling on a timer.

```tsx
useVisibilityChange({
  onVisible: () => refetchNotifications(),
  onHidden: () => pauseExpensiveWork(),
});
```

## Next.js App Router

```ts
import { useCursorListParams, usePagedListParams, usePanelParam } from "@timonwa/react-hooks/next";
import { parseCursorListParams, parsePagedListParams } from "@timonwa/react-hooks/next/server";
```

| Export | What it does |
| --- | --- |
| [`useCursorListParams`](#usecursorlistparams) | List state in the URL for backends that page by cursor (Firestore) |
| [`usePagedListParams`](#usepagedlistparams) | List state in the URL for backends that page by number or offset |
| [`usePanelParam`](#usepanelparam) | A drawer or dialog whose open state is a search param |
| [Server helpers](#server-helpers) | The same parsers for Server Components, plus the API query builders and page range |

These hooks use `next/navigation`, so they need the App Router and Next.js 15.1 or later. Keeping state in the URL means refresh, Back, and open-in-new-tab all land on the same view, and a Server Component can read the same state from its `searchParams` prop.

### List params: which one

Pick by how the API pages. **`useCursorListParams`** is for a backend that pages by cursor, as Firestore does — "next" and "previous" carry a cursor token from the last response, and the page number is display-only. **`usePagedListParams`** is for a backend that pages by number or offset, typically one another team builds — any page can be jumped to, and `toQuery` maps the state onto the API's own param names.

Both behave the same way everywhere else:

- **Filters are an allowlist.** Only params named in `filterKeys` are read as filters. A param that a drawer, a tab, or an OAuth callback put in the URL is never mistaken for one, never makes the list look filtered, and survives `reset()`.
- **Defaults stay out of the URL.** The default limit and sort, page 1, and the "no filter" value (`"all"`, or a filter's entry in `filterDefaults`) are removed rather than written, so the URL only shows what's changed.
- **Any change that means a different list returns to page 1.**
- **History:** changes push an entry by default, so Back undoes a filter, sort, or page. `setSearch` (live, as the user types) always replaces; `submitSearch` pushes once. Two actions in the same tick both apply.
- **Navigation runs in a transition** with `scroll: false`, so the route's Server Components refetch and `isPending` can drive a loading state. Pass `transition` to share one `useTransition` with the rest of the page.
- **`isDirty`** is true when the limit, sort, search, or filters differ from the defaults — the cue for a Clear button. Being on a later page doesn't count.

**Wrap the list in `<Suspense>`.** Both hooks read `useSearchParams()`, and Next.js requires a Suspense boundary above any client component that does, or a statically rendered page fails to build. Put the boundary around the toolbar and table, not the whole page.

**Accessibility.** The hooks change the URL; the page around them still has to tell people what happened:

- Set `aria-busy={isPending}` on the list region while it reloads, rather than only dimming it.
- Announce the outcome in a polite live region that stays mounted — "Showing 11–20 of 41 events", or "No events match these filters" — using [`getListPageRange`](#server-helpers) for the numbers.
- Navigation uses `scroll: false`, so after a page change move focus to the list's heading or the table (with `tabIndex={-1}`), or keyboard users stay on the pager with no sign the rows changed.
- Debounce live search before calling `setSearch` — every call is a navigation — with [`useDebouncedValue`](#usedebouncedvalue), and give the search input a label.
- Mark the current page in a pager with `aria-current="page"`, and the active sort column header with `aria-sort`.

Shared config, on top of each hook's own:

```ts
{
  defaultLimit?: number;                   // default: 10
  maxLimit?: number;                       // default: 50 (cursor), 100 (paged) — a hand-edited ?limit= is capped
  defaultSortBy?: string;                  // default: "createdAt" (cursor), "" — no sort sent (paged)
  defaultSortOrder?: "asc" | "desc";       // default: "desc"
  filterKeys?: readonly string[];          // the filter params this list owns
  filterDefaults?: Record<string, string>; // a filter's own default, where it isn't "all"
  noFilterValue?: string;                  // default: "all"
  historyMode?: "push" | "replace";        // default: "push"
  transition?: [boolean, TransitionStartFunction];
}
```

Shared actions: `setLimit(limit)`, `setSort(sortBy, sortOrder)`, `setSearch(value)`, `submitSearch(value)`, `setFilter(key, value)`, `setFilters(values)`, `reset()`.

### useCursorListParams

```ts
useCursorListParams(config?): {
  params: CursorListParams; // { limit, sortBy, sortOrder, search, cursor, dir, page, total?, filters }
  actions: CursorListActions; // shared actions + goToFirst, goToLast, goToNext, goToPrevious
  queryString: string;        // ready to send to the API
  isDirty: boolean;
  isPending: boolean;
}
```

`goToNext(cursor, total?)` and `goToPrevious(cursor, total?)` take the cursors the API returned and do nothing when it's `null`. `goToLast(total?)` jumps to the end. Pass the `total` the first page reported, so later pages carry it in the URL and the API needn't count again.

```tsx
"use client";
import { useCursorListParams } from "@timonwa/react-hooks/next";

function EventsToolbar({ nextCursor, prevCursor, total }: PageInfo) {
  const { params, actions, isDirty, isPending } = useCursorListParams({ filterKeys: ["status"] });
  return (
    <>
      <select value={params.filters.status ?? "all"} onChange={(e) => actions.setFilter("status", e.target.value)}>
        <option value="all">All</option>
        <option value="live">Live</option>
      </select>
      {isDirty && <button onClick={actions.reset}>Clear</button>}
      <button disabled={!prevCursor || isPending} onClick={() => actions.goToPrevious(prevCursor, total)}>Previous</button>
      <button disabled={!nextCursor || isPending} onClick={() => actions.goToNext(nextCursor, total)}>Next</button>
    </>
  );
}
```

### usePagedListParams

```ts
usePagedListParams(config?: { ...shared; toQuery?: PagedListQueryMapper }): {
  params: PagedListParams;  // { page, limit, sortBy, sortOrder, search, filters }
  actions: PagedListActions; // shared actions + setPage(page)
  queryString: string;       // page & limit by default, or whatever toQuery returns
  isDirty: boolean;
  isPending: boolean;
}
```

`setPage(page)` jumps to any page; page 1 leaves the URL. The query string sends `page`, `limit`, `search`, the filters, and `sortBy`/`sortOrder` only when a sort is set. For an API with its own names, pass `toQuery` — a stable, module-level function, since a new one each render rebuilds the query string.

```tsx
"use client";
import { type PagedListQueryMapper, usePagedListParams } from "@timonwa/react-hooks/next";

const toSkipTake: PagedListQueryMapper = (p) => ({
  skip: (p.page - 1) * p.limit,
  take: p.limit,
  search: p.search,
  ...p.filters,
});

function UsersTable() {
  const { params, actions, queryString } = usePagedListParams({
    defaultLimit: 20,
    filterKeys: ["role"],
    toQuery: toSkipTake,
  });
  const { data } = useQuery({ queryKey: ["users", queryString], queryFn: () => fetchUsers(queryString) });
  return <Pagination page={params.page} totalPages={data?.totalPages ?? 1} onChange={actions.setPage} />;
}
```

### usePanelParam

```ts
usePanelParam(key: string): {
  value: string | null;              // what's open, or null
  isOpen: boolean;
  open: (value?: string) => void;    // default value: "1", for a panel that's only open or closed
  close: () => void;
  hrefFor: (value: string) => Route; // a real link that opens it, keeping the other params
}
```

A drawer or dialog whose open state is a search param (`?edit=evt_1`, or `?import=1` for a panel with no id), so it survives refresh and sharing, and Back closes it. `open` pushes a history entry. `close` goes back to the entry before it, or, when the reader arrived on a shared link with the panel already open, replaces the URL without the param so Back still leaves the page. Switching what's open — the next row's details while the panel is already showing one — replaces the entry instead, so Back closes the panel rather than stepping through every row viewed. Use `hrefFor` for row links, so the panel opens from a real anchor that can also be opened in a new tab. Name panel keys so they don't clash with a list's `filterKeys`.

**Accessibility.** The hook only owns the URL; the panel still needs the dialog behaviour. Render it with [`useOverlayDismiss`](#useoverlaydismiss) (focus moves in, Tab is trapped, Escape closes, focus returns), `role="dialog"`, `aria-modal="true"`, and an `aria-labelledby` pointing at its heading. Escape should call `close`, so it updates the URL like the close button does.

```tsx
const panel = usePanelParam("edit");

<Link href={panel.hrefFor(event.id)}>Edit</Link>;
<Drawer open={panel.isOpen} onClose={panel.close}>
  {panel.value && <EditEventForm id={panel.value} />}
</Drawer>;
```

### Server helpers

```ts
parseCursorListParams(searchParams: SearchParamsInput, config?): Promise<CursorListParams>
parsePagedListParams(searchParams: SearchParamsInput, config?): Promise<PagedListParams>
buildCursorListQueryString(params: CursorListParams): string
buildPagedListQueryString(params: PagedListParams, toQuery?: PagedListQueryMapper): string
getListPageRange(params: { page; limit; dir? }, result: { total; totalPages }): { page; from; to } | null
```

`@timonwa/react-hooks/next/server` has no `"use client"` banner, so a Server Component can call these. `parseCursorListParams` and `parsePagedListParams` take a page's `searchParams` prop (awaited for you) and read it exactly as the matching hook does on the client — pass the same `filterKeys` and defaults on both sides. The `…SearchParams` variants take a `URLSearchParams` instead. `getListPageRange` gives the numbers for a "11–20 of 41" line in either model, and is also exported from `/next` for client components.

```tsx
// app/events/page.tsx
import {
  buildCursorListQueryString,
  parseCursorListParams,
  type SearchParamsInput,
} from "@timonwa/react-hooks/next/server";

export default async function EventsPage({ searchParams }: { searchParams: SearchParamsInput }) {
  const params = await parseCursorListParams(searchParams, { filterKeys: ["status"] });
  const page = await fetchEvents(buildCursorListQueryString(params));
  return <EventsTable page={page} />;
}
```

## SSR and server components

Every hook is a client hook. The built output of the main entry and `/next` carries a `"use client"` banner, so in React Server Component frameworks you can import from this package inside any client component with no extra ceremony — and importing from a server component fails with the framework's clear boundary error rather than a runtime hooks crash. `/next/server` is the exception: it's plain functions with no banner, so Server Components can call them. Hooks that read browser state return deterministic server snapshots so hydration never mismatches, and the real values apply immediately after mount: `false` from `useMediaQuery`, `usePrefersReducedMotion`, `useCanShareNatively` and `useInView`, `null` from `useCookieConsent` and `useActiveSection`, the default theme from `useTheme`, and the fallback from `useStoredState`.

## Contributing

Bug reports and PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
