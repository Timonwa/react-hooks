# useActiveSection

[← All hooks](../README.md)

The id of the section being read, for a table of contents or in-page navigation.

```ts
useActiveSection<TId extends string>(ids: readonly TId[], options?: UseActiveSectionOptions): TId | null

type UseActiveSectionOptions = {
  offset?: number; // default: 120, the reading line in CSS pixels from the top of the window
};
```

The hook returns the id of the last section whose top has scrolled past the reading line, or `null` before the first one reaches it. At the very bottom of the page, the last section wins, since a short final section may never reach the line. Ids with no element on the page are skipped. The hook returns `null` on the server.

It listens to scroll, resize and `hashchange`, and reads the page once per animation frame. It doesn't use `IntersectionObserver`, because a section taller than the screen keeps "intersecting" the whole way through, and the highlight would lag.

The return type keeps your ids' literal union. Pass an `as const` array, or ids mapped from one, and the result is typed as one of those ids. An inline array is fine too, because the hook keys on its contents.

**Accessibility.** Mark the current link with `aria-current="location"`, and show it with more than color, such as weight or a marker. Put the links in a `<nav>` with its own label.

The following table of contents highlights the section being read, falling back to the first section before any is reached:

```tsx
import { useActiveSection } from "@timonwa/react-hooks";

const SECTIONS = [
  { id: "install", title: "Install" },
  { id: "usage", title: "Usage" },
  { id: "faq", title: "FAQ" },
] as const;

const SECTION_IDS = SECTIONS.map((section) => section.id);

export function TableOfContents() {
  const activeId = useActiveSection(SECTION_IDS) ?? SECTIONS[0].id;

  return (
    <nav aria-label="On this page">
      <ul>
        {SECTIONS.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === activeId ? "location" : undefined}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```
