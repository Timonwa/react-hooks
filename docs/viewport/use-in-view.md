# useInView

[← All hooks](../README.md)

Whether an element is on screen, and whether it has been scrolled past.

```ts
useInView<T extends Element = Element>(options?: UseInViewOptions): UseInViewResult<T>

type UseInViewOptions = {
  rootMargin?: string;           // default: "0px"
  threshold?: number | number[]; // default: 0
  once?: boolean;                // default: false, stop watching after it first comes into view
  enabled?: boolean;             // default: true
  targetId?: string;             // watch the element with this id instead of using `ref`
};

type InViewState = { isInView: boolean; hasScrolledPast: boolean };

type UseInViewResult<T extends Element> = InViewState & {
  ref: (element: T | null) => void;
};
```

The hook watches an element with `IntersectionObserver`. Attach `ref` to the element. It's a callback ref, so an element that mounts later or is swapped out is picked up. For an element rendered by another component, pass its `targetId` instead.

`hasScrolledPast` is `true` when the element has left the viewport through its top edge. It tells "the user has scrolled past the hero" apart from "the user hasn't reached it yet", which is the difference a sticky bar needs. Both values are `false` until the first observation. Where `IntersectionObserver` is missing, `isInView` is `true`, so content revealed on scroll is never left hidden.

Use `once` for reveal-on-scroll animations. Use a bottom `rootMargin` to start loading the next page before the user arrives.

**Accessibility.** Content that's visually hidden until something scrolls into view must be hidden from the keyboard and screen readers too: make it `inert` while it's hidden. Gate reveal animations on [`usePrefersReducedMotion`](../theming/use-prefers-reduced-motion.md) or a reduced-motion style. Never make content reachable only by scrolling: an infinite-scroll trigger still needs a real "Load more" button.

The following page shows a sticky buy bar once the hero has scrolled off the top, and keeps the hidden bar `inert`. React 19 accepts a boolean for `inert`:

```tsx
import type { ReactNode } from "react";
import { useInView } from "@timonwa/react-hooks";

type ProductPageProps = { hero: ReactNode; children: ReactNode; onBuy: () => void };

export function ProductPage({ hero, children, onBuy }: ProductPageProps) {
  const { ref, hasScrolledPast } = useInView<HTMLElement>();
  const isHidden = !hasScrolledPast;

  return (
    <>
      <section ref={ref}>{hero}</section>
      {children}
      <aside
        aria-label="Buy"
        inert={isHidden}
        className={isHidden ? "buy-bar" : "buy-bar is-shown"}
      >
        <button type="button" onClick={onBuy}>
          Buy now
        </button>
      </aside>
    </>
  );
}
```

React 18 drops a boolean `inert`, and its types don't declare the prop. On React 18, write `inert={isHidden ? "" : undefined}` instead, and declare the prop once in a `.d.ts` file:

```ts
import "react";

declare module "react" {
  interface HTMLAttributes<T> {
    inert?: "" | undefined;
  }
}
```

The following trigger loads the next page a screen early, and keeps a button for users who don't scroll:

```tsx
import { useEffect } from "react";
import { useInView } from "@timonwa/react-hooks";

type LoadMoreProps = { hasMore: boolean; isLoading: boolean; loadMore: () => void };

export function LoadMore({ hasMore, isLoading, loadMore }: LoadMoreProps) {
  const { ref, isInView } = useInView<HTMLDivElement>({
    rootMargin: "0px 0px 100% 0px",
    enabled: hasMore,
  });

  useEffect(() => {
    if (isInView && hasMore && !isLoading) loadMore();
  }, [isInView, hasMore, isLoading, loadMore]);

  if (!hasMore) return <p>You've reached the end of the list.</p>;
  return (
    <div ref={ref}>
      <button
        type="button"
        aria-disabled={isLoading}
        onClick={isLoading ? undefined : loadMore}
      >
        {isLoading ? "Loading" : "Load more"}
      </button>
    </div>
  );
}
```
