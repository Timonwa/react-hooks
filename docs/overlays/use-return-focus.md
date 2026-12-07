# useReturnFocus

[← All hooks](../README.md)

Puts focus back on whatever opened a popup when the popup closes.

```ts
useReturnFocus(
  open: boolean,
  options?: {
    containerRef?: RefObject<HTMLElement | null>; // the popup, so focus left inside it counts as lost
    enabled?: boolean;                            // default: true
  },
): void
```

When `open` turns true, the hook remembers which element had focus — usually the trigger button. When it turns false, focus goes back to that element, so keyboard and screen-reader users carry on from where they were instead of being dropped at the top of the page. That's the behaviour the WAI-ARIA menu button and disclosure patterns ask for.

Focus only moves back when it was lost: left on the page body because the popup unmounted, or still inside the closed popup (pass `containerRef` so the hook knows the popup's bounds). If the user closed the popup by clicking or tabbing into something else, their focus stays there. Nothing happens if the trigger has left the page.

Use it for non-modal popups — dropdowns, menus, popovers, comboboxes — together with [`useClickOutside`](use-click-outside.md) and [`useEscapeKey`](use-escape-key.md). Modal surfaces get focus return from [`useOverlayDismiss`](use-overlay-dismiss.md).

```tsx
function Menu() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = () => setIsOpen(false);

  useClickOutside({ refs: [menuRef, buttonRef], enabled: isOpen, onClickOutside: close });
  useEscapeKey({ enabled: isOpen, onEscape: close });
  useReturnFocus(isOpen, { containerRef: menuRef });

  return (
    <>
      <button ref={buttonRef} aria-expanded={isOpen} aria-controls="menu" onClick={() => setIsOpen((open) => !open)}>
        Options
      </button>
      {isOpen && <div ref={menuRef} id="menu" role="menu">…</div>}
    </>
  );
}
```
