# useClickOutside

[← All hooks](../README.md)

Dismisses a popup when a press or keyboard focus lands outside it.

```ts
useClickOutside(options: UseClickOutsideOptions): void

type UseClickOutsideOptions = {
  refs:
    | RefObject<HTMLElement | null>
    | RefObject<HTMLElement | null>[]
    | Record<string, RefObject<HTMLElement | null>>;
  onInteractOutside: () => void;
  enabled?: boolean;                     // default: true
  shouldDismissOnFocusOutside?: boolean; // default: true
};
```

`onInteractOutside` fires when a `pointerdown` (mouse, touch or pen) or a `focusin` lands outside every ref you pass. Pass a popup and the button that opens it together, so pressing the button doesn't count as outside. Nothing fires while none of the refs is attached yet. While `enabled` is false, the hook adds no listeners at all.

Dismissing on focus means tabbing out of a popup closes it, instead of leaving it open behind the user's focus. That's the WAI-ARIA expectation for non-modal popups. Set `shouldDismissOnFocusOutside: false` for a popup that stays open while focus is elsewhere.

The hook reads the latest refs and callback on each event, so an inline array or arrow function doesn't re-add the listeners on every render.

Use it for popups, where the page stays usable: dropdowns, popovers, tooltips, comboboxes and inline pickers. Modal overlays such as dialogs and drawers use [`useModalOverlay`](use-modal-overlay.md) instead, and handle clicks on their own backdrop.

**Accessibility.** Outside presses only cover pointer users. Pair the hook with [`useEscapeKey`](use-escape-key.md) for keyboard dismissal, and with [`useReturnFocus`](use-return-focus.md) so focus goes back to the trigger when the popup closes. Give the trigger `aria-expanded` and `aria-controls`.

The following filter popover closes on an outside press, on Tab out of it, or on Escape, and returns focus to its trigger:

```tsx
import { useId, useRef, useState } from "react";
import { useClickOutside, useEscapeKey, useReturnFocus } from "@timonwa/react-hooks";

export function FilterPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const popupId = useId();
  const close = () => setIsOpen(false);

  useClickOutside({
    refs: [popupRef, buttonRef],
    enabled: isOpen,
    onInteractOutside: close,
  });
  useEscapeKey({ enabled: isOpen, onEscape: close });
  useReturnFocus(isOpen, { containerRef: popupRef });

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={popupId}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        Filters
      </button>
      {isOpen && (
        <div ref={popupRef} id={popupId}>
          <label>
            <input type="checkbox" name="archived" /> Show archived
          </label>
        </div>
      )}
    </>
  );
}
```
