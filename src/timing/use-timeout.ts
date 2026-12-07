/**
 * @description Runs `callback` once, `delayMs` after it's set — for redirects
 * after a pause, spinners shown only when loading is slow, and state that
 * changes when a deadline passes. Pass `null` to hold it off.
 *
 * @param callback - Runs once when the delay ends; a new closure each render doesn't restart it
 * @param delayMs - Milliseconds to wait, or `null` for no timer; a change restarts the wait
 * @returns `cancel()` — stops a pending timer, e.g. when the user acts first
 *
 * @example
 * // Show the spinner only if loading takes longer than 300ms
 * const [isSlow, setIsSlow] = useState(false);
 * useTimeout(() => setIsSlow(true), isLoading ? 300 : null);
 */

"use client";

import { useCallback, useEffect, useRef } from "react";

// Browsers fire any setTimeout above this (about 24.8 days) immediately, so
// longer waits are chained in steps of at most this size.
const MAX_TIMEOUT_MS = 2_147_483_647;

export function useTimeout(callback: () => void, delayMs: number | null): () => void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  });
  const cancelRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (delayMs === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A deadline is measured from now, so chaining long waits doesn't drift.
    const endsAt = Date.now() + Math.max(0, delayMs);
    const schedule = () => {
      const remaining = Math.max(0, endsAt - Date.now());
      timer = setTimeout(
        () => (remaining > MAX_TIMEOUT_MS ? schedule() : callbackRef.current()),
        Math.min(remaining, MAX_TIMEOUT_MS),
      );
    };
    schedule();
    const cancel = () => clearTimeout(timer);
    cancelRef.current = cancel;
    return cancel;
  }, [delayMs]);

  return useCallback(() => cancelRef.current(), []);
}
