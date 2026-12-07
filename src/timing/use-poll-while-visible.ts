"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

export type UsePollWhileVisibleOptions = {
  enabled?: boolean;
  shouldTickOnVisible?: boolean;
};

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const getIsDocumentVisible = () => document.visibilityState === "visible";
// Nothing polls on the server; assume visible until the browser says otherwise.
const getServerIsDocumentVisible = () => true;

// Surfaces a failed tick like any uncaught error without stopping the poll.
function reportTickError(error: unknown) {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

/**
 * Calls `onTick` every `intervalMs` while the tab is visible, and not at all
 * while it's hidden — a background tab has nobody to show fresh data to. For
 * live counters, dashboards, and refreshing a server-rendered page. The wait
 * is measured from the end of each tick, so a slow request is never
 * overlapped by the next one, and the first tick comes a full interval after
 * polling starts. To react to the tab being shown or hidden without polling,
 * use `useVisibilityChange`.
 *
 * @param onTick - Runs on each tick; may return a promise, and the next wait starts once it settles
 * @param intervalMs - Time between ticks, in milliseconds
 * @param options.enabled - Whether to poll at all (default: true)
 * @param options.shouldTickOnVisible - Tick at once when the tab comes back, then restart the wait (default: false)
 *
 * @example
 * const router = useRouter();
 * usePollWhileVisible(() => router.refresh(), 30_000, { shouldTickOnVisible: true });
 */
export function usePollWhileVisible(
  onTick: () => unknown,
  intervalMs: number,
  { enabled = true, shouldTickOnVisible = false }: UsePollWhileVisibleOptions = {},
): void {
  const isTickingOnVisible = shouldTickOnVisible;
  // A new closure each render doesn't restart the clock.
  const onTickRef = useRef(onTick);
  useEffect(() => {
    onTickRef.current = onTick;
  });
  // Read live, not tracked through events while enabled: polling switched on in
  // a hidden tab must still wait for the tab to show.
  const isVisible = useSyncExternalStore(
    subscribeToVisibility,
    getIsDocumentVisible,
    getServerIsDocumentVisible,
  );
  const wasHiddenRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (!isVisible) {
      wasHiddenRef.current = true;
      return;
    }
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // A timeout chain rather than setInterval, so the next wait starts only once
    // this tick (and any promise it returned) has finished.
    const tick = async () => {
      try {
        await onTickRef.current();
      } catch (error) {
        reportTickError(error);
      }
      if (!isCancelled) timer = setTimeout(tick, intervalMs);
    };

    // Whatever was missed while hidden is fetched now, not a full interval later.
    const isReturning = wasHiddenRef.current;
    wasHiddenRef.current = false;
    if (isTickingOnVisible && isReturning) void tick();
    else timer = setTimeout(tick, intervalMs);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, isVisible, intervalMs, isTickingOnVisible]);
}
