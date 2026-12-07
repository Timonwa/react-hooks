"use client";

import { type TransitionEvent, useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../theming/use-prefers-reduced-motion.js";

const DEFAULT_EXIT_TIMEOUT_MS = 1000;

export type UseMountTransitionOptions = {
  exitTimeoutMs?: number;
};

export type UseMountTransitionResult = {
  isMounted: boolean;
  isShown: boolean;
  onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
};

/**
 * Drives an enter and exit CSS transition for a component that mounts and
 * unmounts with `open`. Returns `isMounted` (whether to render at all) and
 * `isShown` (whether to apply the open-position classes); keep the element
 * mounted until `onTransitionEnd` fires after the exit.
 *
 * The exit never hangs: with reduced motion it unmounts at once (a
 * `motion-reduce:transition-none` element fires no `transitionend`), and
 * otherwise `exitTimeoutMs` unmounts it if the event never comes.
 *
 * Purely presentational, so it fits anything that appears and disappears —
 * toasts, banners, inline expand and collapse, and modal or non-modal overlays
 * alike. For modal overlays, pair it with `useModalOverlay`; for non-modal
 * ones, with `useClickOutside`.
 *
 * @param open - Whether the component should be showing
 * @param options.exitTimeoutMs - Unmount after this long if no `transitionend` arrives (default: 1000)
 *
 * @example
 * const { isMounted, isShown, onTransitionEnd } = useMountTransition(open);
 */
export function useMountTransition(
  open: boolean,
  { exitTimeoutMs = DEFAULT_EXIT_TIMEOUT_MS }: UseMountTransitionOptions = {},
): UseMountTransitionResult {
  const [isMounted, setIsMounted] = useState(open);
  const [isShown, setIsShown] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  // Adjusted during render, not in effects, so each change costs one render:
  // mount when opening, begin the exit when closing, and skip the exit
  // entirely under reduced motion, where no transitionend will come.
  if (open && !isMounted) setIsMounted(true);
  if (!open && isShown) setIsShown(false);
  if (!open && isMounted && prefersReducedMotion) setIsMounted(false);

  // One frame after mounting, flip to the open position so it transitions in.
  useEffect(() => {
    if (isMounted && open) {
      const frame = requestAnimationFrame(() => setIsShown(true));
      return () => cancelAnimationFrame(frame);
    }
  }, [isMounted, open]);

  // The exit's fallback: an element with no transition styled never fires
  // transitionend and would stay mounted, invisible, over the page.
  useEffect(() => {
    if (open || !isMounted) return;
    const timer = setTimeout(() => setIsMounted(false), exitTimeoutMs);
    return () => clearTimeout(timer);
  }, [open, isMounted, exitTimeoutMs]);

  // Unmount only after the element's own exit transition finishes — ignoring
  // transitions bubbling up from children, and waiting while another of its
  // properties (opacity and transform on different durations) is still running.
  const onTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (open || event.target !== event.currentTarget) return;
    const element = event.currentTarget;
    const isStillRunning =
      typeof element.getAnimations === "function" &&
      element.getAnimations().some((animation) => animation.playState === "running");
    if (!isStillRunning) setIsMounted(false);
  };

  return {
    isMounted,
    isShown,
    onTransitionEnd,
  };
}
