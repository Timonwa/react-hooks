/**
 * @description A drawer or dialog whose open state is a search param
 * (`?panel=edit`, `?album=alb_1`), so it survives refresh and sharing and
 * Back closes it. Opening pushes a history entry; closing goes back to it, or
 * replaces when the panel was deep-linked, so Back from a shared link still
 * leaves the page.
 *
 * @param key - The search param that holds the open panel's value
 * @returns `{ value, isOpen, open, close, hrefFor }`
 *
 * @example
 * const importPanel = usePanelParam("import"); // importPanel.open() → ?import=1
 * const panel = usePanelParam("edit");
 * <Link href={panel.hrefFor(row.id)}>Edit</Link>
 * <Drawer open={panel.isOpen} onClose={panel.close}><EditForm id={panel.value} /></Drawer>
 */

"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef } from "react";

export type PanelParam = {
  /** What the URL says is open under the key, or null when nothing is. */
  value: string | null;
  isOpen: boolean;
  /** Without a value it writes `1`, for a panel that is only open or closed. */
  open: (value?: string) => void;
  close: () => void;
  /** The URL that opens `value`, for a real link; keeps the list's other params. */
  hrefFor: (value: string) => Route;
};

export function usePanelParam(key: string): PanelParam {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const value = searchParams.get(key);
  // Whether this hook pushed the open entry, or the reader arrived on it by link.
  const didPushRef = useRef(false);

  // typedRoutes' documented escape hatch: the current path plus a query string.
  const hrefFor = useCallback(
    (nextValue: string) => {
      const next = new URLSearchParams(searchParamsString);
      next.set(key, nextValue);
      return `${pathname}?${next}` as Route;
    },
    [pathname, searchParamsString, key],
  );

  const open = useCallback(
    (nextValue = "1") => {
      // Switching what's open (the next row's details) replaces the entry, so
      // Back closes the panel instead of stepping through every row viewed.
      if (value !== null) {
        router.replace(hrefFor(nextValue), { scroll: false });
        return;
      }
      didPushRef.current = true;
      router.push(hrefFor(nextValue), { scroll: false });
    },
    [router, hrefFor, value],
  );

  const close = useCallback(() => {
    if (value === null) return;
    if (didPushRef.current) {
      didPushRef.current = false;
      router.back();
      return;
    }
    const next = new URLSearchParams(searchParamsString);
    next.delete(key);
    const query = next.toString();
    router.replace((query ? `${pathname}?${query}` : pathname) as Route, {
      scroll: false,
    });
  }, [router, pathname, searchParamsString, key, value]);

  return useMemo(
    () => ({ value, isOpen: value !== null, open, close, hrefFor }),
    [value, open, close, hrefFor],
  );
}
