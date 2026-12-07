"use client";

import { useCallback, useSyncExternalStore } from "react";

// jsdom and some embedded webviews have no matchMedia; read those as "no match".
const hasMatchMedia = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function";

/**
 * Whether a media query currently matches, updating live — for branching
 * rendering or behavior on a breakpoint (or any media feature) in JS, which
 * CSS alone can't do. For the reduced-motion preference, use
 * `usePrefersReducedMotion`.
 *
 * SSR-safe: the server snapshot is `false`, so the hydration pass matches the
 * server's HTML. Also `false` where `matchMedia` doesn't exist (jsdom test
 * environments), rather than throwing.
 *
 * @param query - A media query, as in CSS
 *
 * @example const isDesktop = useMediaQuery("(min-width: 960px)");
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!hasMatchMedia()) return () => {};
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", onStoreChange);
      return () => mediaQueryList.removeEventListener("change", onStoreChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => hasMatchMedia() && window.matchMedia(query).matches,
    () => false,
  );
}
