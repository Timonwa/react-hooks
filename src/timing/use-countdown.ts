"use client";

import { useCallback, useEffect, useState } from "react";

export type UseCountdownResult = {
  remainingSeconds: number;
  /** "M:SS", for showing beside the control it unlocks. */
  formatted: string;
  isActive: boolean;
  start: () => void;
};

/**
 * Counts down from `durationSeconds` to 0, once per second. Call `start()` to
 * start the countdown, or restart it from the full duration.
 *
 * Measured against the clock, not by counting ticks: browsers slow timers in
 * background tabs, so a tick count would show "Resend in 0:30" long after the
 * wait ended. Coming back to the tab re-reads the clock at once.
 *
 * Don't put `formatted` in an `aria-live` region — it would be announced every
 * second. Announce the start and the end instead.
 *
 * @param durationSeconds - How long the countdown runs for each `start()` call
 * @returns `{ remainingSeconds, formatted, isActive, start }`
 *
 * @example
 * const { formatted, isActive, start } = useCountdown(60);
 * // aria-disabled, not disabled, so focus stays on the button after a press
 * <button type="button" onClick={isActive ? undefined : start} aria-disabled={isActive}>
 *   {isActive ? `Resend in ${formatted}` : "Resend code"}
 * </button>
 */
export function useCountdown(durationSeconds: number): UseCountdownResult {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  // Only read once a countdown starts, and start() sets it, so no clock read in render.
  const [now, setNow] = useState(0);

  const start = useCallback(() => {
    const startedAt = Date.now();
    setNow(startedAt);
    setEndsAt(startedAt + durationSeconds * 1000);
  }, [durationSeconds]);

  const remainingSeconds =
    endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const isActive = remainingSeconds > 0;

  useEffect(() => {
    if (endsAt === null || !isActive) return;
    // Each tick reads the clock, so a late or skipped tick can't make it drift.
    const timer = setInterval(() => setNow(Date.now()), 1000);
    // A tab coming back re-reads the clock now, not when a throttled timer fires.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [endsAt, isActive]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formatted = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return { remainingSeconds, formatted, isActive, start };
}
