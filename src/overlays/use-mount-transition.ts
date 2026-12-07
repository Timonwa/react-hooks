/**
 * @description Enter/exit CSS transitions for any component that mounts and
 * unmounts — overlays, toasts, banners, inline expand/collapse.
 */

"use client";

import { type TransitionEvent, useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../theming/use-prefers-reduced-motion.js";

const DEFAULT_EXIT_TIMEOUT_MS = 1000;

/**
 * Drives an enter/exit CSS transition for a component that mounts and unmounts
 * with `open`. Returns `mounted` (whether to render at all) and `shown` (whether
 * to apply the open-position classes); keep the element mounted until
 * `handleTransitionEnd` fires after the exit.
 *
 * The exit never hangs: with reduced motion it unmounts at once (a
 * `motion-reduce:transition-none` element fires no `transitionend`), and
 * otherwise `exitTimeoutMs` unmounts it if the event never comes.
 *
 * Purely presentational, so it fits anything that appears and disappears —
 * toasts, banners, inline expand/collapse, and modal or non-modal overlays
 * alike. For modal surfaces, pair it with `useOverlayDismiss`; for non-modal
 * ones, with `useClickOutside`.
 *
 * @example const { mounted, shown, handleTransitionEnd } = useMountTransition(open);
 */
export function useMountTransition(
  open: boolean,
  { exitTimeoutMs = DEFAULT_EXIT_TIMEOUT_MS }: { exitTimeoutMs?: number } = {},
) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  // Adjust state during render (not in effects, to avoid cascade warnings):
  // mount when opening, begin the exit when closing.
  if (open && !mounted) setMounted(true);
  if (!open && shown) setShown(false);

  // One frame after mounting, flip to the open position so it transitions in.
  useEffect(() => {
    if (mounted && open) {
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
  }, [mounted, open]);

  // The exit's fallback: an element with no transition (reduced motion, or
  // none styled) never fires transitionend and would stay mounted, invisible,
  // over the page.
  useEffect(() => {
    if (open || !mounted) return;
    if (prefersReducedMotion) {
      setMounted(false);
      return;
    }
    const timer = setTimeout(() => setMounted(false), exitTimeoutMs);
    return () => clearTimeout(timer);
  }, [open, mounted, prefersReducedMotion, exitTimeoutMs]);

  // Unmount only after the element's own exit transition finishes — ignoring
  // transitions bubbling up from children, and waiting while another of its
  // properties (opacity and transform on different durations) is still running.
  const handleTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (open || event.target !== event.currentTarget) return;
    const element = event.currentTarget;
    const isStillRunning =
      typeof element.getAnimations === "function" &&
      element.getAnimations().some((animation) => animation.playState === "running");
    if (!isStillRunning) setMounted(false);
  };

  return { mounted, shown, handleTransitionEnd };
}
