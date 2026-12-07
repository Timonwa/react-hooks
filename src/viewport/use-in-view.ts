"use client";

import { useEffect, useState } from "react";

export type UseInViewOptions = {
  rootMargin?: string;
  threshold?: number | number[];
  once?: boolean;
  enabled?: boolean;
  targetId?: string;
};

export type InViewState = {
  isInView: boolean;
  /** Out of view above the viewport — the reader has scrolled beyond it, not yet reached it. */
  hasScrolledPast: boolean;
};

export type UseInViewResult<T extends Element> = InViewState & {
  ref: (element: T | null) => void;
};

const INITIAL_STATE: InViewState = { isInView: false, hasScrolledPast: false };
// Where IntersectionObserver is missing, report "in view" so content revealed
// on scroll is never left hidden.
const FALLBACK_STATE: InViewState = { isInView: true, hasScrolledPast: false };

/**
 * Whether an element is on screen, and whether it has been
 * scrolled past — for sticky bars that appear once a hero or header leaves,
 * load-more triggers, and reveal-on-scroll animations.
 *
 * @param options.rootMargin - Grows or shrinks the viewport box, as in IntersectionObserver (default: "0px")
 * @param options.threshold - How much of the element must show to count (default: 0)
 * @param options.once - Stop watching after the first time it comes into view (default: false)
 * @param options.enabled - Whether to watch at all (default: true)
 * @param options.targetId - Watch the element with this id instead of using `ref`, for one rendered elsewhere
 * @returns `{ ref, isInView, hasScrolledPast }` — attach `ref` to the element; both flags false until the first observation
 *
 * @example
 * const { ref, hasScrolledPast } = useInView<HTMLElement>();
 * <header ref={ref}>…</header>
 * {hasScrolledPast && <StickyBar />}
 */
export function useInView<T extends Element = Element>({
  rootMargin = "0px",
  threshold = 0,
  once = false,
  enabled = true,
  targetId,
}: UseInViewOptions = {}): UseInViewResult<T> {
  const [state, setState] = useState<InViewState>(INITIAL_STATE);
  // A callback ref held in state, so an element that mounts later (or changes)
  // re-runs the effect — a ref object read once would miss it.
  const [element, setElement] = useState<T | null>(null);
  // An inline threshold array is a new identity each render; compare its contents.
  const thresholdKey = Array.isArray(threshold) ? threshold.join(",") : String(threshold);

  useEffect(() => {
    if (!enabled) return;
    const target = targetId ? document.getElementById(targetId) : element;
    if (!target) return;
    if (typeof IntersectionObserver === "undefined") {
      setState(FALLBACK_STATE);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const isInView = entry.isIntersecting;
        setState({
          isInView,
          hasScrolledPast: !isInView && entry.boundingClientRect.top < 0,
        });
        if (isInView && once) observer.disconnect();
      },
      { rootMargin, threshold: thresholdKey.split(",").map(Number) },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [element, targetId, rootMargin, thresholdKey, once, enabled]);

  return { ...state, ref: setElement };
}
