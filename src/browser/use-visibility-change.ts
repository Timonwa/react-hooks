"use client";

import { useEffect, useRef } from "react";

export type UseVisibilityChangeOptions = {
  enabled?: boolean;
  onVisible?: () => void;
  onHidden?: () => void;
};

/**
 * Calls `onVisible` or `onHidden` as the browser tab is shown or hidden, through
 * the Page Visibility API. Use it to refetch when the user comes back to the
 * tab instead of polling on a timer, or to pause work nobody can see. For
 * polling only while the tab is visible, use `usePollWhileVisible`.
 *
 * @param options.enabled - Whether the listener is active (default: true)
 * @param options.onVisible - Fires when the tab becomes visible (the user switched back)
 * @param options.onHidden - Fires when the tab becomes hidden (the user switched away)
 *
 * @example
 * useVisibilityChange({
 *   onVisible: () => refetchNotifications(),
 * });
 */
export function useVisibilityChange({
  enabled = true,
  onVisible,
  onHidden,
}: UseVisibilityChangeOptions): void {
  // Latest callbacks behind a ref, so inline closures don't re-add the listener.
  const callbacksRef = useRef({ onVisible, onHidden });
  useEffect(() => {
    callbacksRef.current = { onVisible, onHidden };
  });

  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") callbacksRef.current.onVisible?.();
      else callbacksRef.current.onHidden?.();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [enabled]);
}
