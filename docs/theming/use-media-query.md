# useMediaQuery

[← All hooks](../README.md)

Whether a media query matches, updating live and safe to render on the server.

```ts
useMediaQuery(query: string): boolean
```

The hook matches `query` through `matchMedia` and re-renders when the answer changes. Use it to branch rendering or behavior on a breakpoint, or on any other media feature, where CSS alone can't reach.

It returns `false` on the server and during hydration, so the hydration pass matches the server's HTML, and the real value applies right after. It also returns `false` where `matchMedia` doesn't exist, such as jsdom in your component tests, instead of throwing.

For the reduced-motion preference, use [`usePrefersReducedMotion`](use-prefers-reduced-motion.md), which wraps this hook.

**Accessibility.** Zooming in narrows the viewport, so width queries change for users who zoom. Make sure both branches offer the same content and controls, and prefer CSS where it can do the job.

The following navigation renders a sidebar on wide screens and a tab bar on narrow ones:

```tsx
import type { ReactNode } from "react";
import { useMediaQuery } from "@timonwa/react-hooks";

type AppNavProps = { sidebar: ReactNode; tabBar: ReactNode };

export function AppNav({ sidebar, tabBar }: AppNavProps) {
  const isWide = useMediaQuery("(min-width: 60em)");
  return isWide ? sidebar : tabBar;
}
```
