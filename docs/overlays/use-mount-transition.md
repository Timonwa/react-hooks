# useMountTransition

[← All hooks](../README.md)

Enter/exit CSS transitions for anything that mounts and unmounts.

```ts
useMountTransition(open: boolean, options?: { exitTimeoutMs?: number /* default: 1000 */ }): {
  mounted: boolean;   // whether to render the element at all
  shown: boolean;     // whether to apply the open-position classes
  handleTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
}
```

Drives an enter/exit CSS transition for a component that mounts and unmounts with `open`. Render while `mounted`, style off `shown`, and wire `handleTransitionEnd` to the transitioning element so it unmounts only after its exit transition finishes. Transitions bubbling up from children are ignored, and when several of the element's own properties transition on different durations, it waits for the last.

The exit can't hang. When the user prefers reduced motion the element unmounts as soon as it closes, since a `motion-reduce:transition-none` element never fires `transitionend`. Otherwise `exitTimeoutMs` unmounts it if the event never arrives (no transition styled, or the element hidden mid-exit), so a closed overlay is never left mounted, invisible, over the page. Set `exitTimeoutMs` above your longest exit transition.

**When to use it:** it's purely presentational, so it fits anything that appears and disappears — toasts, banners, inline expand/collapse, and both modal and non-modal overlays. It composes with the other two: `useMountTransition` handles the animation, [`useOverlayDismiss`](use-overlay-dismiss.md) or [`useClickOutside`](use-click-outside.md) handles the dismissal, depending on whether the surface is modal.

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
