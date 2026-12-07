/**
 * @description Puts keyboard focus back on whatever opened a popup — usually
 * its trigger button — when the popup closes, so keyboard and screen-reader
 * users carry on from where they were (WAI-ARIA menu button and disclosure
 * patterns). For non-modal popups: dropdowns, menus, popovers, comboboxes.
 * Modal surfaces get this from `useOverlayDismiss`.
 *
 * Focus only moves back when it was lost — left on the page body, or inside
 * the popup that just closed. If the user closed the popup by clicking or
 * tabbing into something else, their focus stays there.
 *
 * @param open - Whether the popup is open
 * @param options.containerRef - The popup's element, so focus left inside it counts as lost
 * @param options.enabled - Whether to restore focus at all (default: true)
 *
 * @example
 * const menuRef = useRef<HTMLDivElement>(null);
 * useReturnFocus(isOpen, { containerRef: menuRef });
 */

"use client";

import { type RefObject, useEffect, useRef } from "react";

export function useReturnFocus(
  open: boolean,
  {
    containerRef,
    enabled = true,
  }: { containerRef?: RefObject<HTMLElement | null>; enabled?: boolean } = {},
): void {
  const openerRef = useRef<HTMLElement | null>(null);
  // The container as it was while open: by the time the close effect runs, a
  // popup that unmounts has already cleared its ref.
  const lastContainerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || !enabled) return;
    // Captured as the popup opens, before anything inside it takes focus.
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lastContainerRef.current = containerRef?.current ?? null;

    return () => {
      const opener = openerRef.current;
      openerRef.current = null;
      const container = lastContainerRef.current;
      // Read after the close commits, when an unmounting popup has taken focus with it.
      queueMicrotask(() => {
        const active = document.activeElement;
        const isLost =
          !active || active === document.body || (container?.contains(active) ?? false);
        if (isLost && opener?.isConnected) opener.focus();
      });
    };
  }, [open, enabled, containerRef]);
}
