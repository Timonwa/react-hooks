/**
 * @description Counts down from `durationSeconds` to 0, once per second. Call
 * `start()` to (re)kick the countdown.
 *
 * Measured against the clock, not by counting ticks: browsers slow timers in
 * background tabs, so a tick count would show "Resend in 0:30" long after the
 * wait ended. Coming back to the tab re-reads the clock at once.
 *
 * Don't put `formatted` in an `aria-live` region — it would be announced every
 * second. Announce the start and the end instead.
 *
 * @param durationSeconds - How long the countdown runs for each `start()` call
 * @returns `{ remaining, formatted, isActive, start }` — remaining seconds, "M:SS" string, active flag, and start function
 *
 * @example
 * const { formatted, isActive, start } = useCountdown(60);
 * <button onClick={start} disabled={isActive}>
 *   {isActive ? `Resend in ${formatted}` : "Resend code"}
 * </button>
 */

"use client";

import { useCallback, useEffect, useState } from "react";

export function useCountdown(durationSeconds: number) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const start = useCallback(() => {
    const startedAt = Date.now();
    setNow(startedAt);
    setEndsAt(startedAt + durationSeconds * 1000);
  }, [durationSeconds]);

  const remaining = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const isActive = remaining > 0;

  useEffect(() => {
    if (endsAt === null || !isActive) return;
    // Each tick reads the clock, so a late or skipped tick can't make it drift.
    const timer = setInterval(() => setNow(Date.now()), 1000);
    // A tab coming back re-reads the clock now, not when a throttled timer fires.
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [endsAt, isActive]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const formatted = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return { remaining, formatted, isActive, start };
}
