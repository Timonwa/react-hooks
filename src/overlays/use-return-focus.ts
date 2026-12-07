"use client";

import { type RefObject, useEffect, useInsertionEffect, useRef } from "react";

export type UseReturnFocusOptions = {
  containerRef?: RefObject<HTMLElement | null>;
  enabled?: boolean;
};

/**
 * Puts keyboard focus back on whatever opened a popup — usually its trigger
 * button — when the popup closes, so keyboard and screen-reader users carry on
 * from where they were (WAI-ARIA menu button and disclosure patterns). For
 * non-modal popups: dropdowns, menus, popovers, comboboxes. Modal overlays get
 * this from `useModalOverlay`.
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
export function useReturnFocus(
  open: boolean,
  { containerRef, enabled = true }: UseReturnFocusOptions = {},
): void {
  const openerRef = useRef<HTMLElement | null>(null);

  // Captured before the popup commits: React runs a child's autoFocus before
  // any layout effect, so by then focus has already left the opener.
  useInsertionEffect(() => {
    if (!open || !enabled) return;
    const { activeElement } = document;
    openerRef.current = activeElement instanceof HTMLElement ? activeElement : null;
  }, [open, enabled]);

  // Counts setups, so a restore queued by a cleanup skips when the effect set up
  // again meanwhile (StrictMode's re-run, or a dependency change while open).
  const setupCountRef = useRef(0);

  useEffect(() => {
    if (!open || !enabled) return;
    setupCountRef.current += 1;
    const setupCount = setupCountRef.current;
    const opener = openerRef.current;
    // The container as it was while open: by the time this cleanup runs, a
    // popup that unmounts has already cleared its ref.
    const container = containerRef?.current ?? null;

    return () => {
      // Read after the close commits, when an unmounting popup has taken focus with it.
      queueMicrotask(() => {
        if (setupCountRef.current !== setupCount) return;
        const focused = document.activeElement;
        const isFocusLost =
          !focused ||
          focused === document.body ||
          (container?.contains(focused) ?? false);
        if (isFocusLost && opener?.isConnected) opener.focus();
      });
    };
  }, [open, enabled, containerRef]);
}
