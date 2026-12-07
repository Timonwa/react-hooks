# usePrefersReducedMotion

[← All hooks](../README.md)

The user's reduced-motion preference, live.

```ts
usePrefersReducedMotion(): boolean
```

Whether the user prefers reduced motion. A CSS `@media (prefers-reduced-motion)` catch-all covers declarative animation, but JS-driven motion — `scrollIntoView({ behavior: "smooth" })`, canvas, spring libraries — bypasses CSS and must be gated in code (WCAG 2.3.3). SSR-safe: `false` on the server, corrected on the client.

```tsx
const skipAnimation = usePrefersReducedMotion();
element.scrollIntoView({ behavior: skipAnimation ? "auto" : "smooth" });
```
