/**
 * @description Whether the component is rendering in the browser — false on
 * the server and during hydration, true right after. For anything that must
 * not render on the server: portals into `document.body`, values only the
 * browser knows, or third-party widgets that touch `window` while rendering.
 *
 * @returns false on the server and the hydration pass, then true
 *
 * @example
 * const isClient = useIsClient();
 * return isClient ? createPortal(<Toast />, document.body) : null;
 */

"use client";

import { useSyncExternalStore } from "react";

// Nothing to subscribe to: the answer changes once, between hydration and the next render.
const subscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
