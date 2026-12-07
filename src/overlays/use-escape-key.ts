/**
 * @description Calls `onEscape` when Escape is pressed — the keyboard half of
 * dismissing non-modal floating UI (dropdowns, popovers, menus), paired with
 * `useClickOutside` for the pointer half. Modal surfaces get Escape from
 * `useOverlayDismiss` and don't need this. With several layers open, only the
 * one enabled last responds, so Escape peels them off one at a time.
 *
 * @param options.onEscape - Fires on Escape; return focus to the trigger here
 * @param options.enabled - Whether this layer is open (default: true)
 *
 * @example
 * useClickOutside({ refs: [menuRef, buttonRef], enabled: isOpen, onClickOutside: close });
 * useEscapeKey({ enabled: isOpen, onEscape: () => { close(); buttonRef.current?.focus(); } });
 */

"use client";

import { useEffect, useRef } from "react";
import { pushEscapeLayer } from "./escape-stack.js";

export function useEscapeKey({
  enabled = true,
  onEscape,
}: {
  enabled?: boolean;
  onEscape: () => void;
}): void {
  // Latest callback behind a ref, so an inline closure doesn't re-stack the layer.
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!enabled) return;
    return pushEscapeLayer({ current: () => onEscapeRef.current() });
  }, [enabled]);
}
