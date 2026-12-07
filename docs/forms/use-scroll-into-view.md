# useScrollIntoView

[← All hooks](../README.md)

Scrolls an element into view smoothly, with its position, behaviour and offset configurable.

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
