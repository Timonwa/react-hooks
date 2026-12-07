"use client";

import {
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  readStorageItem,
  type StorageArea,
  subscribeToStorageItem,
  writeStorageItem,
} from "./web-storage.js";

export type UseStoredStateOptions<T> = {
  storage?: StorageArea;
  parse?: (raw: unknown) => T;
};

export type UseStoredStateResult<T> = readonly [
  T,
  (next: SetStateAction<T>) => void,
  boolean,
];

type StoredItem<T> = { isFound: true; value: T } | { isFound: false };

function parseStoredItem<T>(
  raw: string | null,
  parse: ((raw: unknown) => T) | undefined,
): StoredItem<T> {
  if (raw === null) return { isFound: false };
  try {
    const json: unknown = JSON.parse(raw);
    // Without a parser the stored JSON is trusted to be a T, as documented.
    return { isFound: true, value: parse ? parse(json) : (json as T) };
  } catch {
    // Not JSON, or rejected by `parse`: written by something else or an older build.
    return { isFound: false };
  }
}

function isUpdater<T>(next: SetStateAction<T>): next is (previous: T) => T {
  return typeof next === "function";
}

// Nothing to subscribe to: the answer changes once, between hydration and the next render.
const subscribeToHydration = () => () => {};

type SnapshotCache<T> = { area: StorageArea; key: string; raw: string | null; value: T };

/**
 * `useState` that survives a refresh, persisted as JSON in localStorage (or
 * sessionStorage) and kept in step across components and tabs.
 *
 * Don't store tokens or personal data here: any script on the page can read
 * Web Storage.
 *
 * @param key - The storage key
 * @param fallback - The value before anything is stored, and on the server
 * @param options.storage - `"local"` (default) or `"session"` — session ends when the tab closes
 * @param options.parse - Checks the parsed JSON and returns it typed, or throws to fall back (default: trust the JSON)
 * @returns `[value, setValue, isLoaded]` — `isLoaded` is false on the server and while hydrating
 *
 * @example
 * const [cart, setCart, isLoaded] = useStoredState<CartItem[]>("cart", []);
 * setCart((items) => [...items, item]);
 *
 * @example
 * const [count] = useStoredState("count", 0, {
 *   parse: (raw) => (typeof raw === "number" ? raw : 0),
 * });
 */
export function useStoredState<T>(
  key: string,
  fallback: T,
  { storage = "local", parse }: UseStoredStateOptions<T> = {},
): UseStoredStateResult<T> {
  const parseRef = useRef(parse);
  const fallbackRef = useRef(fallback);
  useEffect(() => {
    parseRef.current = parse;
    fallbackRef.current = fallback;
  });
  // The server and the hydration pass both render the first fallback, so they agree.
  const [serverFallback] = useState(fallback);

  // A value storage refused (full or blocked), held for this component instead.
  const unsavedRef = useRef<{ area: StorageArea; key: string; raw: string } | null>(null);
  // Same text, same value: parsing afresh on every read would return a new
  // object each time, which useSyncExternalStore treats as a change.
  const snapshotRef = useRef<SnapshotCache<T> | null>(null);

  const subscribe = useCallback(
    (onChange: () => void) => subscribeToStorageItem(storage, key, onChange),
    [storage, key],
  );

  const getSnapshot = useCallback((): T => {
    const unsaved = unsavedRef.current;
    const raw =
      unsaved?.area === storage && unsaved.key === key
        ? unsaved.raw
        : readStorageItem(storage, key);
    const cached = snapshotRef.current;
    if (cached?.area === storage && cached.key === key && cached.raw === raw) {
      return cached.value;
    }
    const stored = parseStoredItem(raw, parseRef.current);
    const value = stored.isFound ? stored.value : fallbackRef.current;
    snapshotRef.current = { area: storage, key, raw, value };
    return value;
  }, [storage, key]);

  const value = useSyncExternalStore(subscribe, getSnapshot, () => serverFallback);
  const isLoaded = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );

  const setValue = useCallback(
    (next: SetStateAction<T>) => {
      // Resolved here, not in a state updater: updaters must stay pure, and
      // writing storage isn't.
      const resolved = isUpdater(next) ? next(getSnapshot()) : next;
      const raw = JSON.stringify(resolved);
      // Set before writing, so this component reads the value back even if
      // storage refuses it, and keeps the caller's own object.
      unsavedRef.current = { area: storage, key, raw };
      snapshotRef.current = { area: storage, key, raw, value: resolved };
      if (writeStorageItem(storage, key, raw)) unsavedRef.current = null;
    },
    [storage, key, getSnapshot],
  );

  return [value, setValue, isLoaded] as const;
}
