/**
 * @description Fires a callback when a pointer press (mouse, touch, or pen) —
 * or keyboard focus — lands outside the given ref(s). Accepts a single ref, an
 * array of refs, or a record of refs — the callback fires only when the press
 * or focus is outside all of them, which is what a menu plus its trigger
 * button needs.
 *
 * This is the dismissal for non-modal floating UI — dropdowns, popovers,
 * tooltips, comboboxes — where the page behind stays interactive. Tabbing out
 * of the popup dismisses it too, so it never stays open behind the keyboard
 * user's focus (the WAI-ARIA expectation for non-modal popups). Modal surfaces
 * (dialogs, drawers, bottom sheets) should use `useOverlayDismiss` for
 * Escape/scroll-lock/focus and handle clicks on their own backdrop.
 *
 * @param options.refs - Element ref(s) to detect presses and focus outside of
 * @param options.enabled - Whether the listeners are active (default: true)
 * @param options.dismissOnFocusOutside - Also fire when focus moves outside (default: true)
 * @param options.onClickOutside - Fires when a press or focus lands outside all refs
 *
 * @example
 * const menuRef = useRef<HTMLDivElement>(null);
 * useClickOutside({
 *   refs: [menuRef, buttonRef],
 *   enabled: isOpen,
 *   onClickOutside: () => setIsOpen(false),
 * });
 */

"use client";

import { type RefObject, useEffect, useRef } from "react";

type ElementRefType = RefObject<HTMLElement | null>;
type RefType = ElementRefType | ElementRefType[] | Record<string, ElementRefType>;

interface UseClickOutsideOptionsProps {
  enabled?: boolean;
  refs: RefType;
  dismissOnFocusOutside?: boolean;
  onClickOutside: () => void;
}

function toRefList(refs: RefType): ElementRefType[] {
  if (Array.isArray(refs)) return refs;
  if ("current" in refs) return [refs as ElementRefType];
  return Object.values(refs);
}

export function useClickOutside({
  enabled = true,
  refs,
  dismissOnFocusOutside = true,
  onClickOutside,
}: UseClickOutsideOptionsProps): void {
  // Latest refs and callback behind a ref, so inline arrays and closures don't
  // re-add the document listeners on every render.
  const latestRef = useRef({ refs, onClickOutside });
  useEffect(() => {
    latestRef.current = { refs, onClickOutside };
  });

  useEffect(() => {
    if (!enabled) return;

    const handleOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const { refs: currentRefs, onClickOutside: dismiss } = latestRef.current;
      const elements = toRefList(currentRefs)
        .map((ref) => ref.current)
        .filter((element) => element !== null);
      // Nothing attached yet (the popup hasn't rendered): there's no "outside".
      if (elements.length === 0) return;
      if (elements.every((element) => !element.contains(target))) dismiss();
    };

    // pointerdown covers mouse, touch, and pen with a single listener; focusin
    // catches Tab (or a script) moving focus elsewhere, and bubbles unlike focus.
    document.addEventListener("pointerdown", handleOutside);
    if (dismissOnFocusOutside) document.addEventListener("focusin", handleOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("focusin", handleOutside);
    };
  }, [enabled, dismissOnFocusOutside]);
}
