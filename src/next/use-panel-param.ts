/**
 * @description A drawer or dialog whose open state is a search param
 * (`?panel=edit`, `?album=alb_1`), so it survives refresh and sharing and
 * Back closes it. Opening pushes a history entry and switching what's open
 * replaces it. Closing goes back when the entry behind is this page with the
 * panel closed, and replaces otherwise (a shared link, a filter changed while
 * open), so it never leaves a dead entry. Opens by `open()`, by a link to
 * `getHref()` or from another instance are all tracked the same way.
 *
 * @param key - The search param that holds the open panel's value
 * @returns `{ value, isOpen, open, close, getHref }`
 *
 * @example
 * const importPanel = usePanelParam("import"); // importPanel.open() → ?import=1
 * const panel = usePanelParam("edit");
 * <Link href={panel.getHref(row.id)} replace={panel.isOpen}>Edit</Link>
 * <Drawer open={panel.isOpen} onClose={panel.close}><EditForm id={panel.value} /></Drawer>
 */

"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";

// Where the panel marks live in `history.state`, beside the router's own keys.
const PANEL_HISTORY_STATE_KEY = "__reactHooksPanelParam";

export type UsePanelParamResult = {
  /** What the URL says is open under the key, or null when nothing is. */
  value: string | null;
  isOpen: boolean;
  /** Without a value it writes `1`, for a panel that is only open or closed. */
  open: (value?: string) => void;
  close: () => void;
  /** The URL that opens `value`, for a real link; keeps the list's other params. */
  getHref: (value: string) => Route;
};

type PanelObservation = {
  pathname: string;
  query: string;
  key: string;
  value: string | null;
  historyLength: number;
};

/** What the entry behind the current one holds: this page with the panel closed. */
type PanelEntryMark = { query: string; base: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getQueryWithout(query: string, key: string): string {
  const searchParams = new URLSearchParams(query);
  searchParams.delete(key);
  return searchParams.toString();
}

// typedRoutes' documented escape hatch: the current path plus a query string.
function buildRoute(pathname: string, query: string): Route {
  return (query ? `${pathname}?${query}` : pathname) as Route;
}

function readHistoryMark(key: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  const state: unknown = window.history.state;
  if (!isRecord(state)) return undefined;
  const marks = state[PANEL_HISTORY_STATE_KEY];
  if (!isRecord(marks)) return undefined;
  const base = marks[key];
  return typeof base === "string" ? base : undefined;
}

// In history.state, so every instance, a remount and Back/Forward all see it.
// No URL argument: the router has nothing to navigate to, only the entry's state changes.
function writeHistoryMark(key: string, base: string): void {
  const state: unknown = window.history.state;
  const currentState = isRecord(state) ? state : {};
  const marks = currentState[PANEL_HISTORY_STATE_KEY];
  window.history.replaceState(
    {
      ...currentState,
      [PANEL_HISTORY_STATE_KEY]: { ...(isRecord(marks) ? marks : {}), [key]: base },
    },
    "",
  );
}

export function usePanelParam(key: string): UsePanelParamResult {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const value = searchParams.get(key);
  const observationRef = useRef<PanelObservation | null>(null);
  // This instance's copy of the mark: the router can rewrite history.state
  // (a refresh, a Server Action) without the URL changing.
  const markRef = useRef<PanelEntryMark | null>(null);

  useEffect(() => {
    const previous = observationRef.current;
    const historyLength = window.history.length;
    observationRef.current = {
      pathname,
      query: searchParamsString,
      key,
      value,
      historyLength,
    };
    const previousMark = markRef.current;
    markRef.current = null;
    if (value === null) return;

    const base = getQueryWithout(searchParamsString, key);
    const storedBase = readHistoryMark(key);
    if (storedBase !== undefined) {
      markRef.current = { query: searchParamsString, base: storedBase };
      return;
    }
    const isSamePage =
      previous !== null && previous.pathname === pathname && previous.key === key;
    if (!isSamePage || getQueryWithout(previous.query, key) !== base) return;

    // Closed to open over the same list: a push, by `open()` or a link.
    const isOpenedOverBase = previous.value === null;
    // Open to open with no new entry: a replace, which drops the entry's state.
    const isSwitchedInPlace =
      previous.value !== null &&
      historyLength === previous.historyLength &&
      previousMark?.base === base;
    if (isOpenedOverBase || isSwitchedInPlace) {
      writeHistoryMark(key, base);
      markRef.current = { query: searchParamsString, base };
    }
  }, [pathname, searchParamsString, key, value]);

  const getHref = useCallback(
    (nextValue: string) => {
      const nextSearchParams = new URLSearchParams(searchParamsString);
      nextSearchParams.set(key, nextValue);
      return buildRoute(pathname, nextSearchParams.toString());
    },
    [pathname, searchParamsString, key],
  );

  const open = useCallback(
    (nextValue = "1") => {
      // Switching what's open (the next row's details) replaces the entry, so
      // Back closes the panel instead of stepping through every row viewed.
      if (value !== null) router.replace(getHref(nextValue), { scroll: false });
      else router.push(getHref(nextValue), { scroll: false });
    },
    [router, getHref, value],
  );

  const close = useCallback(() => {
    if (value === null) return;
    const base = getQueryWithout(searchParamsString, key);
    const mark = markRef.current;
    const markedBase =
      readHistoryMark(key) ??
      (mark?.query === searchParamsString ? mark.base : undefined);
    if (markedBase === base) {
      router.back();
      return;
    }
    router.replace(buildRoute(pathname, base), { scroll: false });
  }, [router, pathname, searchParamsString, key, value]);

  return useMemo(
    () => ({ value, isOpen: value !== null, open, close, getHref }),
    [value, open, close, getHref],
  );
}
