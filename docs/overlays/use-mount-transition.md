# useMountTransition

[← All hooks](../README.md)

Enter and exit CSS transitions for anything that mounts and unmounts.

```ts
useMountTransition(open: boolean, options?: UseMountTransitionOptions): UseMountTransitionResult

type UseMountTransitionOptions = {
  exitTimeoutMs?: number; // default: 1000
};

type UseMountTransitionResult = {
  isMounted: boolean; // whether to render the element at all
  isShown: boolean;   // whether to apply the open-position classes
  onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
};
```

Render the element while `isMounted` is true, style it from `isShown`, and pass `onTransitionEnd` to the transitioning element. On open, `isMounted` turns true at once and `isShown` one animation frame later, so the element transitions in from its closed position. On close, `isShown` turns false first, and `isMounted` stays true until the element's own exit transition ends. Transitions bubbling up from children are ignored. When several of the element's properties transition on different durations, the hook waits for the last.

The exit can't hang. When the user prefers reduced motion, the element unmounts as soon as `open` turns false, because an element with its transition removed fires no `transitionend`. Otherwise, `exitTimeoutMs` unmounts it if the event never arrives, such as when no transition is styled. Set `exitTimeoutMs` longer than your longest exit transition.

The hook only handles the animation, so it fits anything that appears and disappears: toasts, banners, inline expand and collapse, and overlays. For dismissal, pair it with [`useModalOverlay`](use-modal-overlay.md) for a modal overlay or [`useClickOutside`](use-click-outside.md) for a popup, and pass them the same `open`.

**Accessibility.** Remove the transition when the user prefers reduced motion, with `motion-reduce:transition-none` in Tailwind or a `prefers-reduced-motion` media query. For content that announces something, such as a toast, keep the live region mounted and put the transitioning element inside it. A live region that mounts with its message often isn't announced.

The following toast slides in inside a status region that stays mounted, and drops the transition under reduced motion:

```tsx
import { useMountTransition } from "@timonwa/react-hooks";

type ToastProps = { open: boolean; message: string };

export function Toast({ open, message }: ToastProps) {
  const { isMounted, isShown, onTransitionEnd } = useMountTransition(open);
  const position = isShown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0";

  return (
    <div role="status" className="fixed bottom-4 right-4">
      {isMounted && (
        <div
          onTransitionEnd={onTransitionEnd}
          className={`transition duration-300 motion-reduce:transition-none ${position}`}
        >
          {message}
        </div>
      )}
    </div>
  );
}
```
