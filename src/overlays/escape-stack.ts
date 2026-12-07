/**
 * @description One Escape listener for every open layer, so only the topmost
 * — the one opened last — is dismissed. Without it, Escape in a popover inside
 * a dialog would close both (WAI-ARIA: Escape closes the innermost layer).
 * Shared by `useEscapeKey` and `useOverlayDismiss`; not exported publicly.
 */

type EscapeHandler = { current: () => void };

const stack: EscapeHandler[] = [];

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  // Something inside handled it already (a combobox clearing its input), or an
  // IME is mid-composition and Escape cancels that instead.
  if (event.defaultPrevented || event.isComposing) return;
  const top = stack.at(-1);
  if (!top) return;
  // Claimed, so nothing outside these hooks acts on the same press.
  event.preventDefault();
  top.current();
}

/** Puts a layer on top of the stack; the returned function takes it off. */
export function pushEscapeLayer(handler: EscapeHandler): () => void {
  if (stack.length === 0) document.addEventListener("keydown", onKeyDown);
  stack.push(handler);
  return () => {
    const index = stack.lastIndexOf(handler);
    if (index !== -1) stack.splice(index, 1);
    if (stack.length === 0) document.removeEventListener("keydown", onKeyDown);
  };
}
