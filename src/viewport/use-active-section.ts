/**
 * @description The id of the section currently being read — for a table of
 * contents or in-page nav that highlights where the reader is.
 *
 * @param ids - The section element ids, in page order
 * @param options.offset - How far below the top of the window a heading counts as read (default: 120)
 * @returns The id of the last section whose top has passed the reading line, or null before the first
 *
 * @example
 * const activeId = useActiveSection(["intro", "setup", "usage"]);
 * <a href="#setup" aria-current={activeId === "setup" ? "location" : undefined}>Setup</a>
 */

"use client";

import { useCallback, useSyncExternalStore } from "react";

const DEFAULT_READING_LINE = 120;

// A scroll listener rather than IntersectionObserver: a section taller than the
// viewport keeps "intersecting" throughout, so the observer stays silent while
// the reader moves through it and the highlight lags.
function subscribe(onChange: () => void) {
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("hashchange", schedule);
  return () => {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("hashchange", schedule);
  };
}

function readActiveSection(ids: readonly string[], readingLine: number): string | null {
  // At the very bottom the last section wins — it may be too short to ever reach the line.
  const isAtBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const present = ids.filter((id) => document.getElementById(id));
  if (isAtBottom && present.length > 0) return present.at(-1) ?? null;

  let active: string | null = null;
  for (const id of present) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top <= readingLine) active = id;
  }
  return active;
}

const getServerSnapshot = () => null;

export function useActiveSection(
  ids: readonly string[],
  { offset = DEFAULT_READING_LINE }: { offset?: number } = {},
): string | null {
  // Keyed on the contents, so an inline array doesn't resubscribe every render.
  const idsKey = ids.join("\u0000");
  const getSnapshot = useCallback(
    () => readActiveSection(idsKey ? idsKey.split("\u0000") : [], offset),
    [idsKey, offset],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
