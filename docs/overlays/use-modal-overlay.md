# useModalOverlay

[← All hooks](../README.md)

Escape, scroll lock, an inert page behind and focus handling for dialogs, drawers and other modal overlays.

```ts
useModalOverlay(options: UseModalOverlayOptions): void

type UseModalOverlayOptions = {
  open: boolean;
  onDismiss: () => void; // called on Escape
  panelRef: RefObject<HTMLElement | null>;
};
```

While `open` is true, the hook does five things:

- **Escape:** pressing it calls `onDismiss`.
- **Scroll lock:** `<body>` gets `overflow: hidden`, so the page behind doesn't scroll.
- **Inert page:** every sibling of the panel and of each of its ancestors, up to `<body>`, gets the `inert` attribute. Neither Tab nor a screen reader's virtual cursor reaches the page behind. Elements already inert in your own markup are left alone.
- **Focus moves in:** it goes to an element marked `data-autofocus`, else the first tabbable element, else the panel itself. When something in the panel already has focus, such as a field with `autoFocus`, focus stays there.
- **Tab is trapped:** Tab and Shift+Tab cycle among the panel's visible tabbable elements. Elements that are hidden, inside a closed `<details>` or inert are skipped. With nothing tabbable, Tab focuses the panel.

When `open` turns false, or the component unmounts, the hook undoes all of this. It moves focus back to the element that had focus before the overlay opened. It records that element before the panel's own `autoFocus` runs, so focus returns to the trigger rather than to a field inside the panel. An opener that was removed from the page while the overlay was open gets no focus back.

The panel's ancestors stay reachable and their siblings don't. Render your backdrop as an ancestor of the panel, not as its sibling, because an inert backdrop receives no clicks.

Modal overlays and popups stack. Escape closes only the topmost layer, whether it came from this hook or from [`useEscapeKey`](use-escape-key.md). Only the topmost modal overlay traps Tab, so a confirmation opened over a drawer keeps focus. Layers opened in separate commits stack in the order they opened. Layers opened in the same commit stack by render order, so a popover opened together with its dialog sits on top and closes first.

The hook ignores an Escape pressed during IME composition. It also ignores one that something in the panel already handled with `event.preventDefault()`, such as a combobox clearing its input. It calls `preventDefault()` on the Escape it acts on, so nothing else handles the same press.

Use it for anything that takes over the page: dialogs, drawers, bottom sheets, command palettes, lightboxes and full-screen navigation. For popups that leave the page usable, such as dropdowns, popovers and tooltips, use [`useClickOutside`](use-click-outside.md), [`useEscapeKey`](use-escape-key.md) and [`useReturnFocus`](use-return-focus.md) instead. Locking or hiding the page behind a popup would be a bug.

The hook doesn't handle clicks on the backdrop, because modal overlays differ there. A command palette closes on one; a dialog with unsaved changes shouldn't. Put that handler on your own backdrop. Pair the hook with [`useMountTransition`](use-mount-transition.md) when the overlay animates in and out.

**Accessibility.** The hook owns focus, the Tab trap and the inert page; the markup is yours. Give the panel `role="dialog"` (or `"alertdialog"` for a confirmation), `aria-modal="true"` and `aria-labelledby` pointing at its heading. Add `tabIndex={-1}`, so the panel can take focus when it holds nothing tabbable. Show a visible close button too, because not every user has an Escape key.

The following drawer wraps its panel in a backdrop that closes it on click, and names the dialog by its heading:

```tsx
import { type ReactNode, useId, useRef } from "react";
import { useModalOverlay } from "@timonwa/react-hooks";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

export function Drawer({ open, onClose, title, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalOverlay({ open, onDismiss: onClose, panelRef });

  if (!open) return null;
  return (
    // The backdrop wraps the panel, so it stays clickable while the page is inert.
    <div className="backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
```
