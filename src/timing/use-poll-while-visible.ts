/**
 * @description Calls `onTick` every `intervalMs` while the tab is visible, and
 * not at all while it's hidden — a background tab has nobody to show fresh
 * data to. For live counters, dashboards, and refreshing a server-rendered page.
 * The wait is measured from the end of each tick, so a slow request is never
 * overlapped by the next one.
 *
 * @param onTick - Runs on each tick; may return a promise, and the next wait starts once it settles
 * @param intervalMs - Time between ticks
 * @param options.enabled - Whether to poll at all (default: true)
 * @param options.tickOnVisible - Tick at once when the tab comes back, then restart the wait (default: false)
 *
 * @example
 * const router = useRouter();
 * usePollWhileVisible(() => router.refresh(), 30_000, { tickOnVisible: true });
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { useVisibilityChange } from "../browser/use-visibility-change.js";

const isDocumentVisible = () =>
  typeof document === "undefined" || document.visibilityState === "visible";

// Surfaces a failed tick like any uncaught error without stopping the poll.
function report(error: unknown) {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

export function usePollWhileVisible(
  onTick: () => unknown,
  intervalMs: number,
  {
    enabled = true,
    tickOnVisible = false,
  }: { enabled?: boolean; tickOnVisible?: boolean } = {},
): void {
  // A new closure each render doesn't restart the clock.
  const onTickRef = useRef(onTick);
  useEffect(() => {
    onTickRef.current = onTick;
  });
  const [isVisible, setIsVisible] = useState(isDocumentVisible);
  const wasHiddenRef = useRef(false);

  useVisibilityChange({
    enabled,
    onVisible: () => setIsVisible(true),
    onHidden: () => {
      wasHiddenRef.current = true;
      setIsVisible(false);
    },
  });

  useEffect(() => {
    if (!enabled || !isVisible) return;
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // A timeout chain rather than setInterval, so the next wait starts only once
    // this tick (and any promise it returned) has finished.
    const tick = async () => {
      try {
        await onTickRef.current();
      } catch (error) {
        report(error);
      }
      if (!isCancelled) timer = setTimeout(tick, intervalMs);
    };

    // Whatever was missed while hidden is fetched now, not a full interval later.
    const isReturning = wasHiddenRef.current;
    wasHiddenRef.current = false;
    if (tickOnVisible && isReturning) void tick();
    else timer = setTimeout(tick, intervalMs);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, isVisible, intervalMs, tickOnVisible]);
}
