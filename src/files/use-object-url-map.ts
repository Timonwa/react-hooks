/**
 * @description Maintains a map of object URLs for a dynamic list of files —
 * creates a URL when an item first appears, revokes it when the item leaves the
 * list, and revokes everything on unmount. Safe for upload queues / duplicate
 * lists where items are added and removed over time.
 *
 * Pass stable (module-level or memoized) `getId` / `getFile` accessors so the
 * reconciliation effect only re-runs when `items` actually changes.
 *
 * @param items - The current list of items
 * @param getId - Stable unique id for an item (used as the map key)
 * @param getFile - The Blob/File to create an object URL for
 * @returns A record of id → object URL
 *
 * @example
 * const getId = (i: QueueItem) => i.id;
 * const getFile = (i: QueueItem) => i.file;
 * const urls = useObjectUrlMap(queue, getId, getFile);
 */

"use client";

import { useEffect, useRef, useState } from "react";

export function useObjectUrlMap<T>(
  items: T[],
  getId: (item: T) => string,
  getFile: (item: T) => Blob,
): Record<string, string> {
  const [urlMap, setUrlMap] = useState<Record<string, string>>({});
  // The live id → URL map. Kept in a ref and reconciled in the effect itself,
  // so creating and revoking URLs never happens inside a state updater.
  const urlsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const current = urlsRef.current;
    const activeIds = new Set(items.map(getId));
    const next: Record<string, string> = {};
    let changed = false;

    for (const item of items) {
      const id = getId(item);
      const existing = current[id];
      if (existing) {
        next[id] = existing;
      } else {
        next[id] = URL.createObjectURL(getFile(item));
        changed = true;
      }
    }
    for (const [id, url] of Object.entries(current)) {
      if (!activeIds.has(id)) {
        URL.revokeObjectURL(url);
        changed = true;
      }
    }

    urlsRef.current = next;
    if (changed) setUrlMap(next);
  }, [items, getId, getFile]);

  // Revoke everything on unmount. Clearing the ref lets a remount (Strict Mode
  // runs one in development) create fresh URLs rather than reuse revoked ones.
  useEffect(() => {
    return () => {
      for (const url of Object.values(urlsRef.current)) URL.revokeObjectURL(url);
      urlsRef.current = {};
    };
  }, []);

  return urlMap;
}
