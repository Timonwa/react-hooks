# useClickOutside

[← All hooks](../README.md)

Dismissal for non-modal floating UI (dropdowns, popovers, tooltips).

```ts
useClickOutside(options: {
  refs: RefObject<HTMLElement | null> | RefObject<HTMLElement | null>[] | Record<string, RefObject<HTMLElement | null>>;
  onClickOutside: () => void;
  enabled?: boolean;               // default: true
  dismissOnFocusOutside?: boolean; // default: true
}): void
```

Fires `onClickOutside` when a pointer press (mouse, touch, or pen — one `pointerdown` listener covers all three) or keyboard focus lands outside the given ref(s). Accepts a single ref, an array, or a record of refs — the callback fires only when the press or focus is outside **all** of them, which is what you want for a menu plus the button that opens it. Nothing fires while none of the refs is attached yet.

Dismissing when focus leaves means Tabbing out of a dropdown closes it, rather than leaving it open behind the keyboard user's focus — the WAI-ARIA expectation for non-modal popups. Turn it off with `dismissOnFocusOutside: false` for a popup that should stay open while focus is elsewhere. Pair it with [`useEscapeKey`](use-escape-key.md) for the Escape half of dismissal.

**When to use it:** this is the dismissal mechanism for *non-modal* floating UI — dropdowns, popovers, tooltips, comboboxes, inline pickers — anything that floats over a page that stays interactive behind it. For *modal* surfaces (dialogs, drawers, bottom sheets), use [`useOverlayDismiss`](use-overlay-dismiss.md) instead and handle clicks on the backdrop itself.

```tsx
const menuRef = useRef<HTMLDivElement>(null);
const buttonRef = useRef<HTMLButtonElement>(null);

useClickOutside({
  refs: [menuRef, buttonRef],
  enabled: isOpen, // no listener at all while closed
  onClickOutside: () => setIsOpen(false),
});
```
