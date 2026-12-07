# useOverlayDismiss

[← All hooks](../README.md)

The modal shell — Escape, scroll lock, and focus handling for dialogs, drawers, sheets, palettes.

```ts
useOverlayDismiss(options: {
  open: boolean;
  onDismiss: () => void;
  panelRef: RefObject<HTMLElement | null>;
}): void
```

The behaviours every **modal** overlay shares, in one hook: **Escape** calls `onDismiss`, the body is scroll-locked while `open`, and focus management is handled — focus moves into the panel when it opens (preferring an element marked `[data-autofocus]`, else the first focusable element, else the panel itself), **Tab and Shift+Tab cycle within the panel** while it's open (the WAI-ARIA dialog pattern), and focus returns to the previously focused element on close.

Dialogs can stack. Escape goes to the topmost layer only (see [`useEscapeKey`](use-escape-key.md)), and only the topmost dialog traps Tab, so a confirmation opened over a drawer keeps focus.

**When to use it:** any surface that takes over the page and blocks interaction behind it — dialogs, drawers, bottom sheets, command palettes (⌘K), image lightboxes, full-screen mobile nav. Escape, scroll lock, and focus handling are what make a modal accessible, so none of them are optional.

**When not to:** non-modal floating UI (dropdowns, tooltips, popovers), where the page behind stays interactive — scroll-locking it or moving focus there would be a bug; use [`useClickOutside`](use-click-outside.md) for those. Click-outside is deliberately not bundled here either, because modals vary on backdrop-click behaviour (a ⌘K palette dismisses, an unsaved-changes dialog shouldn't) — put that on your own backdrop (see the example). Pair with [`useMountTransition`](use-mount-transition.md) when the overlay animates in and out.

```tsx
function Drawer({ open, onClose, children }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlayDismiss({ open, onDismiss: onClose, panelRef });

  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div ref={panelRef} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
```
