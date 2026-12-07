# useScrollIntoView

[← All hooks](../README.md)

Scrolls an element into view on demand, with its position, behavior and offset configurable.

```ts
useScrollIntoView<T extends HTMLElement = HTMLElement>(options?: UseScrollIntoViewOptions): UseScrollIntoViewResult<T>

type UseScrollIntoViewOptions = {
  offset?: number;               // default: 24, in CSS pixels
  block?: ScrollLogicalPosition; // default: "start"
  behavior?: ScrollBehavior;     // default: "smooth"
};

type UseScrollIntoViewResult<T extends HTMLElement> = {
  ref: ElementRefObject<T>;
  scrollIntoView: () => void;
};
```

Attach `ref` to the element, and call `scrollIntoView()` to bring it into view. `ElementRefObject<T>` is the ref type for the React version your app has installed, so `ref` attaches to a JSX element under React 18 and 19 alike. The scroll waits one animation frame, so content rendered in the same update, such as an error alert, exists before the browser measures.

`block` decides where the element lands in the viewport:

- `"start"` brings it to the top.
- `"center"` brings it to the middle, which suits an item in a long list.
- `"end"` brings it to the bottom.
- `"nearest"` scrolls the shortest distance.

`offset` is space in CSS pixels left between the element and the viewport edge, such as room for a sticky header. The hook applies it as `scroll-margin` for that one scroll, then puts the element's own value back.

When the user prefers reduced motion, the hook scrolls with `"instant"` whatever `behavior` says. A script-driven smooth scroll ignores CSS reduced-motion rules, so the hook checks the preference itself (WCAG 2.3.3). It uses `"instant"` rather than `"auto"`, because `"auto"` follows the page's CSS `scroll-behavior`, which is often smooth.

To bring a form's errors into view after an invalid submit, use [`useFormErrorScroll`](use-form-error-scroll.md), which also moves focus.

**Accessibility.** Scrolling doesn't move focus. When the user needs to read or act on what you scrolled to, move focus there too. Give a target that isn't interactive `tabIndex={-1}`, so it can take focus.

The following page scrolls to its results heading and focuses it, clearing an 80-pixel sticky header:

```tsx
import type { ReactNode } from "react";
import { useScrollIntoView } from "@timonwa/react-hooks";

export function SearchResults({ children }: { children: ReactNode }) {
  const { ref, scrollIntoView } = useScrollIntoView<HTMLHeadingElement>({ offset: 80 });

  const showResults = () => {
    scrollIntoView();
    ref.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <button type="button" onClick={showResults}>
        Skip to results
      </button>
      <h2 ref={ref} tabIndex={-1}>
        Results
      </h2>
      {children}
    </>
  );
}
```

The following list centers its current step whenever the step changes:

```tsx
import { useEffect } from "react";
import { useScrollIntoView } from "@timonwa/react-hooks";

type StepListProps = { steps: readonly string[]; currentIndex: number };

export function StepList({ steps, currentIndex }: StepListProps) {
  const { ref, scrollIntoView } = useScrollIntoView<HTMLLIElement>({ block: "center" });

  useEffect(() => {
    scrollIntoView();
  }, [currentIndex, scrollIntoView]);

  return (
    <ol>
      {steps.map((step, index) => (
        <li
          key={step}
          ref={index === currentIndex ? ref : undefined}
          aria-current={index === currentIndex ? "step" : undefined}
        >
          {step}
        </li>
      ))}
    </ol>
  );
}
```
