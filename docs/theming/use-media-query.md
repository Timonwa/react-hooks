# useMediaQuery

[← All hooks](../README.md)

Live media-query matching, SSR-safe.

```ts
useMediaQuery(query: string): boolean
```

Whether a media query currently matches, updating live via `matchMedia` — for branching rendering or behaviour on a breakpoint (or any media feature) in JS, which CSS alone cannot do. SSR-safe: the server snapshot is `false`, so first paint matches hydration; the real value applies right after. It also reads `false` rather than throwing where `matchMedia` doesn't exist, such as jsdom in your component tests.

```tsx
const isDesktop = useMediaQuery("(min-width: 960px)");
return isDesktop ? <SidebarLayout /> : <BottomTabsLayout />;
```
