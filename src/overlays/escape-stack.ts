// One Escape listener for every open layer, so only the topmost is dismissed.
// Without it, Escape in a popover inside a dialog would close both (WAI-ARIA:
// Escape closes the innermost layer). Shared by `useEscapeKey` and
// `useModalOverlay`; not exported publicly.

import { createLayerStack } from "./layer-stack.js";

type EscapeHandler = { current: () => void };

const escapeLayers = createLayerStack<EscapeHandler>();

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  // Something inside handled it already (a combobox clearing its input), or an
  // IME is mid-composition and Escape cancels that instead.
  if (event.defaultPrevented || event.isComposing) return;
  const topLayer = escapeLayers.top();
  if (!topLayer) return;
  // Claimed, so nothing outside these hooks acts on the same press.
  event.preventDefault();
  topLayer.current();
}

/** Puts a layer on the stack in its place; the returned function takes it off. */
export function pushEscapeLayer(handler: EscapeHandler, layerOrder: number): () => void {
  if (escapeLayers.size === 0) document.addEventListener("keydown", handleKeyDown);
  const popLayer = escapeLayers.push(handler, layerOrder);
  return () => {
    popLayer();
    if (escapeLayers.size === 0) document.removeEventListener("keydown", handleKeyDown);
  };
}
