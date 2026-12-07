"use client";

import { useMediaQuery } from "../theming/use-media-query.js";

/**
 * Whether to offer the device's own share sheet — true only on a touch device
 * whose browser has `navigator.share` (and, when `data` is given, can share
 * that payload). Desktop browsers that expose the API get a share menu of your
 * own instead, which is what people there expect.
 *
 * @param data - The payload to check with `navigator.canShare`, where supported
 * @returns false on the server and while hydrating, then the real answer
 *
 * @example
 * const canShare = useCanShareNatively();
 * {canShare ? <button onClick={() => navigator.share({ url }).catch(() => {})}>Share</button> : <ShareMenu />}
 */
export function useCanShareNatively(data?: ShareData): boolean {
  // Read through a media query so the server and the hydration pass agree on false.
  const isTouchDevice = useMediaQuery("(pointer: coarse)");
  if (!isTouchDevice || typeof navigator === "undefined") return false;
  if (typeof navigator.share !== "function") return false;
  // Some browsers have share() but reject certain payloads, such as files.
  if (data && typeof navigator.canShare === "function") return navigator.canShare(data);
  return true;
}
