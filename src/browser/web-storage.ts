// Web Storage as an external store for useSyncExternalStore: safe reads and
// writes, and change notifications for one key from other tabs (the "storage"
// event) and from this tab (which that event never reaches). Used by
// `useStoredState` and `ThemeProvider`; not exported publicly.

export type StorageArea = "local" | "session";

export function getWebStorage(area: StorageArea): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return area === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    // Some privacy modes throw on access rather than returning null.
    return null;
  }
}

export function readStorageItem(area: StorageArea, key: string): string | null {
  try {
    return getWebStorage(area)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

type ItemListener = { area: StorageArea; key: string; onChange: () => void };

const sameTabListeners = new Set<ItemListener>();

/** Writes the item and tells this tab's readers; false when storage refused it. */
export function writeStorageItem(area: StorageArea, key: string, value: string): boolean {
  let isSaved = false;
  try {
    const storage = getWebStorage(area);
    if (storage) {
      storage.setItem(key, value);
      isSaved = true;
    }
  } catch {
    // Full or blocked: the caller keeps the value in memory instead.
  }
  for (const listener of sameTabListeners) {
    if (listener.area === area && listener.key === key) listener.onChange();
  }
  return isSaved;
}

/** Calls `onChange` when the item changes in this tab or another; returns the unsubscribe. */
export function subscribeToStorageItem(
  area: StorageArea,
  key: string,
  onChange: () => void,
): () => void {
  const listener: ItemListener = { area, key, onChange };
  sameTabListeners.add(listener);
  // A null key is another tab calling clear().
  const handleStorage = (event: StorageEvent) => {
    if (event.storageArea !== getWebStorage(area)) return;
    if (event.key === key || event.key === null) onChange();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    sameTabListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}
