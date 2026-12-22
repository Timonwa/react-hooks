"use client";

import { type RefObject, useEffect, useInsertionEffect, useRef, useState } from "react";
import { pushEscapeLayer } from "./escape-stack.js";
import { makeOutsideInert } from "./inert-outside.js";
import { createLayerStack, getNextLayerOrder } from "./layer-stack.js";
import { getTabbableElements } from "./tabbable.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export type UseModalOverlayOptions = {
  open: boolean;
  onDismiss: () => void;
  panelRef: RefObject<HTMLElement | null>;
};

// Open modals. Only the top one traps Tab — a dialog opened over another would
// otherwise have the outer trap pull focus back out of it.
const openModals = createLayerStack<object>();

function getFocusedElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const { activeElement } = document;
  return activeElement instanceof HTMLElement ? activeElement : null;
}

/**
 * The behaviors every modal overlay shares — dialogs, drawers, bottom sheets,
 * command palettes, lightboxes, full-screen nav: Escape-to-dismiss, body
 * scroll lock, the page behind made `inert`, and focus handling — moves focus
 * into the panel (preferring an explicit `[data-autofocus]` target), traps Tab
 * and Shift+Tab inside it while open (the WAI-ARIA dialog pattern), and
 * restores focus to the opener on close.
 *
 * Use it for overlays that take over the page and block interaction behind
 * them; those behaviors are what make a modal accessible, so none are
 * optional. Don't use it for non-modal popups (dropdowns, tooltips, popovers):
 * the page behind those stays interactive, so locking or hiding it would be a
 * bug; use `useClickOutside` and `useEscapeKey` there instead. Click-outside
 * isn't included, because modals vary on backdrop clicks, so that stays with
 * each overlay's own backdrop. Pair it with `useMountTransition` when the
 * overlay animates in and out.
 *
 * The panel and its ancestors stay reachable; everything beside them, up to
 * `<body>`, is inert while the overlay is open.
 *
 * @param options.open - Whether the overlay is open
 * @param options.onDismiss - Fires on Escape
 * @param options.panelRef - The overlay's panel; focus moves into it and stays there
 *
 * @example useModalOverlay({ open, onDismiss: close, panelRef });
 */
export function useModalOverlay({
  open,
  onDismiss,
  panelRef,
}: UseModalOverlayOptions): void {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });
  const [layerOrder] = useState(getNextLayerOrder);

  // Captured before the panel commits: React runs a child's autoFocus before
  // any layout effect, so by then focus has already left the opener.
  const openerRef = useRef<HTMLElement | null>(null);
  useInsertionEffect(() => {
    if (open) openerRef.current = getFocusedElement();
  }, [open]);

  useIsomorphicLayoutEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const restoreOutside = panel ? makeOutsideInert(panel) : () => {};

    const modal = {};
    const popModal = openModals.push(modal, layerOrder);
    // Escape goes through the shared layer stack, so it closes only the topmost
    // layer — a popover inside this dialog first, then the dialog.
    const popEscapeLayer = pushEscapeLayer(
      { current: () => onDismissRef.current() },
      layerOrder,
    );

    // Trap Tab inside the panel: cycle from the last tabbable back to the first
    // (and the reverse for Shift+Tab), and pull focus back in when it has
    // escaped to the page behind.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || openModals.top() !== modal) return;
      const currentPanel = panelRef.current;
      if (!currentPanel) return;
      const tabbables = getTabbableElements(currentPanel);
      const first = tabbables[0];
      const last = tabbables.at(-1);
      if (!first || !last) {
        event.preventDefault();
        currentPanel.focus();
        return;
      }
      const focused = document.activeElement;
      const isOutside = !currentPanel.contains(focused);
      if (event.shiftKey) {
        if (focused === first || isOutside) {
          event.preventDefault();
          last.focus();
        }
      } else if (focused === last || isOutside) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    // Prefer an explicit [data-autofocus] target, else the first tabbable. A
    // field that took focus through autoFocus keeps it.
    if (panel && !panel.contains(document.activeElement)) {
      const focusTarget =
        panel.querySelector<HTMLElement>("[data-autofocus]") ??
        getTabbableElements(panel)[0] ??
        panel;
      focusTarget.focus();
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      popEscapeLayer();
      popModal();
      restoreOutside();
      document.body.style.overflow = previousOverflow;
    };
  }, [open, panelRef, layerOrder]);

  // Restored from a passive cleanup: React re-focuses whatever held focus
  // before a commit once its DOM changes land, which would undo a restore made
  // from a layout cleanup while the panel stays mounted (an exit transition).
  useEffect(() => {
    if (!open) return;
    const opener = openerRef.current;
    // An opener removed while the overlay was open can't take focus back.
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);
}
