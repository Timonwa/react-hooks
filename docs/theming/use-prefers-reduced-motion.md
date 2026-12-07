# usePrefersReducedMotion

[← All hooks](../README.md)

The user's reduced-motion preference, live.

```ts
usePrefersReducedMotion(): boolean
```

The hook returns `true` when the user has asked their system for less motion, and updates when they change the setting. It's [`useMediaQuery`](use-media-query.md) with `(prefers-reduced-motion: reduce)`, so it returns `false` on the server and during hydration, then the real value.

A CSS `prefers-reduced-motion` rule covers declarative animation. Motion driven from JavaScript, such as a smooth `scrollTo`, a canvas animation or a spring library, bypasses CSS and needs gating in code (WCAG 2.3.3). [`useScrollIntoView`](../forms/use-scroll-into-view.md) and [`useMountTransition`](../overlays/use-mount-transition.md) already check the preference.

**Accessibility.** Gating your motion on this hook is the accessibility work; there's nothing else to wire up.

The following carousel scrolls by one card per button press, smoothly unless the user prefers reduced motion:

```tsx
import { type ReactNode, useRef } from "react";
import { usePrefersReducedMotion } from "@timonwa/react-hooks";

export function CardCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const scrollByCard = (direction: 1 | -1) => {
    trackRef.current?.scrollBy({
      left: direction * trackRef.current.clientWidth,
      behavior: prefersReducedMotion ? "instant" : "smooth",
    });
  };

  return (
    <section aria-label="Featured articles">
      <button type="button" onClick={() => scrollByCard(-1)}>
        Previous
      </button>
      <div ref={trackRef} className="flex overflow-x-auto">
        {children}
      </div>
      <button type="button" onClick={() => scrollByCard(1)}>
        Next
      </button>
    </section>
  );
}
```
