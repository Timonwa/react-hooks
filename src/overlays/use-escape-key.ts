"use client";

import { useEffect, useRef, useState } from "react";
import { pushEscapeLayer } from "./escape-stack.js";
import { getNextLayerOrder } from "./layer-stack.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export type UseEscapeKeyOptions = {
  onEscape: () => void;
  enabled?: boolean;
};

/**
 * Calls `onEscape` when Escape is pressed — the keyboard half of dismissing
 * non-modal popups (dropdowns, popovers, menus), paired with `useClickOutside`
 * for the pointer half. Modal overlays get Escape from `useModalOverlay` and
 * don't need this. With several layers open, only the one enabled last
 * responds, so Escape peels them off one at a time; layers enabled together
 * stack parent beneath child.
 *
 * @param options.onEscape - Fires on Escape
 * @param options.enabled - Whether this layer is open (default: true)
 *
 * @example
 * useClickOutside({ refs: [menuRef, buttonRef], enabled: isOpen, onInteractOutside: close });
 * useEscapeKey({ enabled: isOpen, onEscape: close });
 * useReturnFocus(isOpen, { containerRef: menuRef });
 */
export function useEscapeKey({ enabled = true, onEscape }: UseEscapeKeyOptions): void {
  // Latest callback behind a ref, so an inline closure doesn't re-stack the layer.
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });
  const [layerOrder] = useState(getNextLayerOrder);

  useIsomorphicLayoutEffect(() => {
    if (!enabled) return;
    return pushEscapeLayer({ current: () => onEscapeRef.current() }, layerOrder);
  }, [enabled, layerOrder]);
}
