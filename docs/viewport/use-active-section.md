# useActiveSection

[← All hooks](../README.md)

The id of the section being read, for a table of contents or in-page nav.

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
