# useEscapeKey

[← All hooks](../README.md)

Escape-to-close for popups, closing only the topmost open layer.

```ts
useEscapeKey(options: UseEscapeKeyOptions): void

type UseEscapeKeyOptions = {
  onEscape: () => void;
  enabled?: boolean; // default: true
};
```

`onEscape` runs when the user presses Escape while `enabled` is true. Each open layer, from this hook or from [`useModalOverlay`](use-modal-overlay.md), joins one shared stack, and only the topmost layer responds. Escape in a popover inside a dialog closes the popover, and the next press closes the dialog, as WAI-ARIA expects.

Layers enabled in separate commits stack in the order they opened. Layers enabled in the same commit stack by render order, parent beneath child, so a popover opened together with its dialog closes first.

The hook ignores an Escape that something inside already handled with `event.preventDefault()`, such as a combobox clearing its input, and one pressed during IME composition. It calls `preventDefault()` on the Escape it acts on, so nothing else handles the same press. A new `onEscape` closure on each render doesn't move the layer in the stack.

It's the keyboard half of dismissing a popup; [`useClickOutside`](use-click-outside.md) is the pointer half. Modal overlays get Escape from `useModalOverlay` and don't need this hook.

**Accessibility.** Escape isn't the only way out: give the popup a visible close control too. Pair the hook with [`useReturnFocus`](use-return-focus.md) so focus goes back to the trigger when the popup closes, and give the trigger `aria-expanded` and `aria-controls`.

The following help popup closes on Escape or its Close button, but not on outside presses, and returns focus to its trigger:

```tsx
import { useId, useRef, useState } from "react";
import { useEscapeKey, useReturnFocus } from "@timonwa/react-hooks";

export function ShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const popupId = useId();
  const close = () => setIsOpen(false);

  useEscapeKey({ enabled: isOpen, onEscape: close });
  useReturnFocus(isOpen, { containerRef: popupRef });

  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={popupId}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        Keyboard shortcuts
      </button>
      {isOpen && (
        <div ref={popupRef} id={popupId}>
          <p>Press / to search and ? to open this help.</p>
          <button type="button" onClick={close}>
            Close
          </button>
        </div>
      )}
    </>
  );
}
```
