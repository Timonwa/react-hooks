"use client";

import { type RefObject, useCallback, useRef } from "react";

export type UseScrollIntoViewOptions = {
  offset?: number;
  block?: ScrollLogicalPosition;
  behavior?: ScrollBehavior;
};

/**
 * The ref an element-targeting hook hands back, typed for the React version
 * the app has installed: `RefObject<T>` under React 18, `RefObject<T | null>`
 * under React 19. Either way it can be passed straight to a JSX `ref`.
 */
// React 18's RefObject<T> already allows null in `current`, React 19's doesn't,
// and React 18 rejects a RefObject<T | null> on a JSX ref; this reads which applies.
export type ElementRefObject<T> = null extends RefObject<T>["current"]
  ? RefObject<T>
  : RefObject<T | null>;

export type UseScrollIntoViewResult<T extends HTMLElement> = {
  ref: ElementRefObject<T>;
  scrollIntoView: () => void;
};

/** Scrolls one element into view with the hook's options; shared with `useFormErrorScroll`. */
export function scrollElementIntoView(
  element: HTMLElement,
  { offset = 24, block = "start", behavior = "smooth" }: UseScrollIntoViewOptions = {},
): void {
  if (typeof element.scrollIntoView !== "function") return;
  // JS-driven smooth scrolling bypasses CSS reduced-motion rules, so gate it
  // here (WCAG 2.3.3). "instant", not "auto": auto follows the page's CSS
  // `scroll-behavior`, which is often smooth.
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Applied only for this call, then put back: the browser reads it when the
  // scroll starts, and leaving it would override the element's own styles.
  const previousMargin = element.style.scrollMargin;
  element.style.scrollMargin = `${offset}px`;
  element.scrollIntoView({
    behavior: prefersReducedMotion ? "instant" : behavior,
    block,
  });
  element.style.scrollMargin = previousMargin;
}

/**
 * Returns `{ ref, scrollIntoView }` for smoothly scrolling the ref element into
 * view on demand — bringing a form's error alert into view after a failed
 * submit, or centring the active item in a long list.
 *
 * @param options.offset - Space around the element in CSS pixels, applied as scroll-margin (default: 24)
 * @param options.block - Where the element lands in the viewport: "start", "center", "end" or "nearest" (default: "start")
 * @param options.behavior - "smooth", "instant" or "auto"; smooth becomes instant when the user prefers reduced motion (default: "smooth")
 * @returns `{ ref, scrollIntoView }` — attach `ref` to the target, call `scrollIntoView()` to scroll
 *
 * @example
 * const { ref, scrollIntoView } = useScrollIntoView<HTMLFormElement>();
 * useEffect(() => { if (hasErrors) scrollIntoView(); }, [hasErrors, scrollIntoView]);
 * return <form ref={ref}>...</form>;
 */
export function useScrollIntoView<T extends HTMLElement = HTMLElement>({
  offset = 24,
  block = "start",
  behavior = "smooth",
}: UseScrollIntoViewOptions = {}): UseScrollIntoViewResult<T> {
  // The cast picks the installed React's ref shape; the runtime object is the same.
  const ref = useRef<T>(null) as ElementRefObject<T>;

  const scrollIntoView = useCallback(() => {
    // Deferred to the next frame, so newly rendered content (an error alert)
    // is in the DOM before the scroll position is measured.
    requestAnimationFrame(() => {
      if (ref.current) scrollElementIntoView(ref.current, { offset, block, behavior });
    });
  }, [offset, block, behavior]);

  return { ref, scrollIntoView };
}
