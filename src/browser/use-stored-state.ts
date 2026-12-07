/**
 * @description `useState` that survives a refresh, persisted as JSON in
 * localStorage (or sessionStorage) and kept in step across tabs.
 *
 * @param key - The storage key
 * @param fallback - The value before anything is stored, and on the server
 * @param options.storage - `"local"` (default) or `"session"` — session ends when the tab closes
 * @returns `[value, setValue, isLoaded]` — `isLoaded` is false until storage has been read
 *
 * @example
 * const [cart, setCart, isLoaded] = useStoredState<CartItem[]>("cart", []);
 * setCart((items) => [...items, item]);
 */

"use client";

import { type SetStateAction, useCallback, useEffect, useRef, useState } from "react";

type StorageKind = "local" | "session";

function getStorage(kind: StorageKind): Storage | null {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    // Some privacy modes throw on access rather than returning null.
    return null;
  }
}

function read<T>(storage: Storage | null, key: string): { found: boolean; value?: T } {
  try {
    const stored = storage?.getItem(key);
    if (stored === null || stored === undefined) return { found: false };
    return { found: true, value: JSON.parse(stored) as T };
  } catch {
    // Not JSON — written by something else, or an older build. Treat as absent.
    return { found: false };
  }
}

// Same-tab counterpart of the "storage" event, which only reaches other tabs.
const SAME_TAB_EVENT = "timonwa:stored-state";

type SameTabDetail = {
  key: string;
  storage: StorageKind;
  value: unknown;
  source: object;
};

export function useStoredState<T>(
  key: string,
  fallback: T,
  { storage = "local" }: { storage?: StorageKind } = {},
): readonly [T, (next: SetStateAction<T>) => void, boolean] {
  const [value, setValue] = useState<T>(fallback);
  const [isLoaded, setIsLoaded] = useState(false);
  // The latest value, so a functional update can be resolved in the setter
  // itself — state updaters must stay pure, and writing storage isn't.
  const valueRef = useRef(fallback);
  const self = useRef({}).current;

  const accept = useCallback((next: T) => {
    valueRef.current = next;
    setValue(next);
  }, []);

  // Read in an effect, not during render: a prerendered page has the fallback
  // in its HTML, and reading storage while rendering would break hydration.
  // biome-ignore lint/correctness/useExhaustiveDependencies: fallback is the initial value only.
  useEffect(() => {
    const stored = read<T>(getStorage(storage), key);
    accept(stored.found ? (stored.value as T) : fallback);
    setIsLoaded(true);
  }, [key, storage, accept]);

  // Other tabs (the "storage" event) and other components in this tab (our own
  // event) writing the same key.
  useEffect(() => {
    const target = getStorage(storage);
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== target || event.key !== key) return;
      const stored = read<T>(target, key);
      if (stored.found) accept(stored.value as T);
    };
    const onSameTab = (event: Event) => {
      const detail = (event as CustomEvent<SameTabDetail>).detail;
      if (detail.source === self || detail.key !== key || detail.storage !== storage)
        return;
      accept(detail.value as T);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SAME_TAB_EVENT, onSameTab);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SAME_TAB_EVENT, onSameTab);
    };
  }, [key, storage, accept, self]);

  // Written in the setter, not an effect on `value`: that effect would run in
  // the same commit as the read with the fallback in hand and overwrite storage.
  const set = useCallback(
    (next: SetStateAction<T>) => {
      const resolved =
        typeof next === "function"
          ? (next as (previous: T) => T)(valueRef.current)
          : next;
      accept(resolved);
      try {
        getStorage(storage)?.setItem(key, JSON.stringify(resolved));
      } catch {
        // Full or blocked — the value still holds for this page.
      }
      window.dispatchEvent(
        new CustomEvent<SameTabDetail>(SAME_TAB_EVENT, {
          detail: { key, storage, value: resolved, source: self },
        }),
      );
    },
    [key, storage, accept, self],
  );

  return [value, set, isLoaded] as const;
}
