# useInView

[← All hooks](../README.md)

Whether an element is on screen, and whether it has been scrolled past.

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

**Accessibility.** Content that's visually hidden until something scrolls into view must be hidden from assistive tech and the keyboard too — set `inert` (or `aria-hidden` plus `tabIndex={-1}` on its controls) while it's hidden, as below. Gate reveal animations on [`usePrefersReducedMotion`](../theming/use-prefers-reduced-motion.md) or a `motion-reduce` style, and never make content reachable only by scrolling: an infinite-scroll sentinel still needs a real "Load more" button for keyboard and switch users.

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
