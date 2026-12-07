# useEscapeKey

[← All hooks](../README.md)

Escape-to-close for non-modal floating UI — the keyboard half of `useClickOutside`.

```ts
useEscapeKey(options: {
  onEscape: () => void;
  enabled?: boolean; // default: true
}): void
```

Calls `onEscape` when Escape is pressed. It's the keyboard half of dismissing non-modal floating UI, so pair it with [`useClickOutside`](use-click-outside.md) for the pointer half. Modal surfaces get Escape from [`useOverlayDismiss`](use-overlay-dismiss.md) and don't need this.

Open layers form a stack shared with `useOverlayDismiss`: only the one opened last responds, so Escape in a menu inside a dialog closes the menu, and the next press closes the dialog (the WAI-ARIA behaviour). An Escape that something inside already handled (`event.preventDefault()`, as a combobox clearing its input does) or one pressed mid-IME-composition is left alone.

**Accessibility.** When a popup closes, focus has to go back to the control that opened it, or keyboard users are dropped at the top of the page. Pair this hook with [`useReturnFocus`](use-return-focus.md), which does that, as below. The trigger should also carry `aria-expanded` and `aria-controls`.

```tsx
useClickOutside({ refs: [menuRef, buttonRef], enabled: isOpen, onClickOutside: close });
useEscapeKey({ enabled: isOpen, onEscape: close });
useReturnFocus(isOpen, { containerRef: menuRef });
```
