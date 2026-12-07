"use client";

import { type RefObject, useEffect, useRef } from "react";

type OutsideRef = RefObject<HTMLElement | null>;
type OutsideRefs = OutsideRef | OutsideRef[] | Record<string, OutsideRef>;

export type UseClickOutsideOptions = {
  onInteractOutside: () => void;
  refs: OutsideRefs;
  enabled?: boolean;
  shouldDismissOnFocusOutside?: boolean;
};

// A ref's `current` is an element or null. A record of refs with a key named
// "current" holds a ref there instead, so it isn't mistaken for a single ref.
function isSingleRef(refs: OutsideRefs): refs is OutsideRef {
  if (Array.isArray(refs) || !("current" in refs)) return false;
  const current: unknown = refs.current;
  return current === null || !(typeof current === "object" && "current" in current);
}

function toRefList(refs: OutsideRefs): OutsideRef[] {
  if (Array.isArray(refs)) return refs;
  if (isSingleRef(refs)) return [refs];
  return Object.values(refs);
}

/**
 * Fires a callback when a pointer press (mouse, touch or pen) or keyboard
 * focus lands outside the given ref(s). Accepts a single ref, an array of refs
 * or a record of refs; the callback fires only when the press or focus is
 * outside all of them, which is what a menu plus its trigger button needs.
 *
 * This is the dismissal for non-modal popups — dropdowns, popovers, tooltips,
 * comboboxes — where the page behind stays interactive. Tabbing out of the
 * popup dismisses it too, so it never stays open behind the keyboard user's
 * focus (the WAI-ARIA expectation for non-modal popups). Modal overlays
 * (dialogs, drawers, bottom sheets) use `useModalOverlay` for Escape, scroll
 * lock and focus, and handle clicks on their own backdrop.
 *
 * @param options.refs - Element ref(s) to detect presses and focus outside of
 * @param options.onInteractOutside - Fires when a press or focus lands outside all refs
 * @param options.enabled - Whether the listeners are active (default: true)
 * @param options.shouldDismissOnFocusOutside - Also fire when focus moves outside (default: true)
 *
 * @example
 * const menuRef = useRef<HTMLDivElement>(null);
 * useClickOutside({
 *   refs: [menuRef, buttonRef],
 *   enabled: isOpen,
 *   onInteractOutside: () => setIsOpen(false),
 * });
 */
export function useClickOutside({
  enabled = true,
  refs,
  shouldDismissOnFocusOutside = true,
  onInteractOutside,
}: UseClickOutsideOptions): void {
  const isFocusDismissing = shouldDismissOnFocusOutside;
  const outsideCallback = onInteractOutside;

  // Latest refs and callback behind a ref, so inline arrays and closures don't
  // re-add the document listeners on every render.
  const latestRef = useRef({ refs, outsideCallback });
  useEffect(() => {
    latestRef.current = { refs, outsideCallback };
  });

  useEffect(() => {
    if (!enabled) return;

    const handleOutsideEvent = (event: Event) => {
      const eventTarget = event.target;
      if (!(eventTarget instanceof Node)) return;
      const { refs: currentRefs, outsideCallback: dismiss } = latestRef.current;
      const elements = toRefList(currentRefs)
        .map((ref) => ref.current)
        .filter((element) => element !== null);
      // Nothing attached yet (the popup hasn't rendered): there's no "outside".
      if (elements.length === 0) return;
      if (elements.every((element) => !element.contains(eventTarget))) dismiss?.();
    };

    // pointerdown covers mouse, touch and pen with one listener; focusin catches
    // Tab (or a script) moving focus elsewhere, and bubbles unlike focus.
    document.addEventListener("pointerdown", handleOutsideEvent);
    if (isFocusDismissing) document.addEventListener("focusin", handleOutsideEvent);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideEvent);
      document.removeEventListener("focusin", handleOutsideEvent);
    };
  }, [enabled, isFocusDismissing]);
}
