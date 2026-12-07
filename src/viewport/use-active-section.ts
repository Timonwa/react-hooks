"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const DEFAULT_READING_LINE = 120;

export type UseActiveSectionOptions = {
  offset?: number;
};

// A scroll listener rather than IntersectionObserver: a section taller than the
// viewport keeps "intersecting" throughout, so the observer stays silent while
// the reader moves through it and the highlight lags.
function subscribe(onChange: () => void) {
  let frame = 0;
  const scheduleRead = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };
  window.addEventListener("scroll", scheduleRead, { passive: true });
  window.addEventListener("resize", scheduleRead);
  window.addEventListener("hashchange", scheduleRead);
  return () => {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener("scroll", scheduleRead);
    window.removeEventListener("resize", scheduleRead);
    window.removeEventListener("hashchange", scheduleRead);
  };
}

function readActiveSection<TId extends string>(
  ids: readonly TId[],
  readingLine: number,
): TId | null {
  // At the very bottom the last section wins — it may be too short to ever reach the line.
  const isAtBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const presentIds = ids.filter((id) => document.getElementById(id));
  if (isAtBottom && presentIds.length > 0) return presentIds.at(-1) ?? null;

  let activeId: TId | null = null;
  for (const id of presentIds) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top <= readingLine) activeId = id;
  }
  return activeId;
}

const getServerSnapshot = () => null;

/**
 * The id of the section currently being read — for a table of contents or
 * in-page nav that highlights where the reader is.
 *
 * @param ids - The section element ids, in page order
 * @param options.offset - How far below the top of the window, in CSS pixels, a heading counts as read (default: 120)
 * @returns The id of the last section whose top has passed the reading line, or null before the first
 *
 * @example
 * const activeId = useActiveSection(["intro", "setup", "usage"]);
 * <a href="#setup" aria-current={activeId === "setup" ? "location" : undefined}>Setup</a>
 */
export function useActiveSection<TId extends string>(
  ids: readonly TId[],
  { offset = DEFAULT_READING_LINE }: UseActiveSectionOptions = {},
): TId | null {
  // Keyed on the contents, so an inline array doesn't resubscribe every render.
  const idsKey = ids.join("\u0000");
  // biome-ignore lint/correctness/useExhaustiveDependencies: idsKey stands in for the array's identity
  const stableIds = useMemo(() => ids, [idsKey]);
  const getSnapshot = useCallback(
    () => readActiveSection(stableIds, offset),
    [stableIds, offset],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
