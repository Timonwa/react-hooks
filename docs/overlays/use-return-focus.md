# useReturnFocus

[← All hooks](../README.md)

Puts focus back on whatever opened a popup when the popup closes.

```ts
useReturnFocus(open: boolean, options?: UseReturnFocusOptions): void

type UseReturnFocusOptions = {
  containerRef?: RefObject<HTMLElement | null>; // the popup, so focus left inside it counts as lost
  enabled?: boolean;                            // default: true
};
```

When `open` turns true, the hook records which element had focus, usually the trigger button. It records it before the popup's own `autoFocus` runs, so a popup that focuses a field on open still returns to its trigger. When `open` turns false, focus goes back to that element, so keyboard and screen-reader users carry on from where they were. The WAI-ARIA menu button and disclosure patterns ask for this.

Focus moves back only when it was lost: left on `<body>` because the popup unmounted, or still inside the closed popup. Pass `containerRef` so the hook knows the popup's bounds. When the user closed the popup by clicking or tabbing into something else, focus stays there. Nothing happens when the trigger has left the page.

Use it for popups such as dropdowns, menus, popovers and comboboxes, together with [`useClickOutside`](use-click-outside.md) and [`useEscapeKey`](use-escape-key.md). Modal overlays get focus return from [`useModalOverlay`](use-modal-overlay.md).

**Accessibility.** Returning focus is the accessibility fix itself. The trigger still needs `aria-expanded` and `aria-controls`, and the popup needs the role its pattern calls for. A list of links is a disclosure, not a `role="menu"`.

The following navigation shows its links as a disclosure, which closes on an outside press, on Tab out of it, or on Escape:

```tsx
import { useId, useRef, useState } from "react";
import { useClickOutside, useEscapeKey, useReturnFocus } from "@timonwa/react-hooks";

export function ProductsNav() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const close = () => setIsOpen(false);

  useClickOutside({
    refs: [listRef, buttonRef],
    enabled: isOpen,
    onInteractOutside: close,
  });
  useEscapeKey({ enabled: isOpen, onEscape: close });
  useReturnFocus(isOpen, { containerRef: listRef });

  return (
    <nav aria-label="Products">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        Products
      </button>
      {isOpen && (
        <ul ref={listRef} id={listId}>
          <li>
            <a href="/products/analytics">Analytics</a>
          </li>
          <li>
            <a href="/products/billing">Billing</a>
          </li>
        </ul>
      )}
    </nav>
  );
}
```
