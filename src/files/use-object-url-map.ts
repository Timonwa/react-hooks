"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Maintains a map of object URLs for a dynamic list of files: creates a URL
 * when an item first appears, revokes it when the item leaves the list, and revokes everything on unmount. Safe for upload queues and
 * duplicate lists where items are added and removed over time.
 *
 * Render the URLs only in `<img>`, `<video>` or `<audio>`: a picked SVG or
 * HTML file opened as a page runs its own script on your origin.
 *
 * Pass stable (module-level or memoized) `getId` / `getFile` accessors so the
 * reconciliation effect only re-runs when `items` actually changes.
 *
 * @param items - The current list of items
 * @param getId - Stable unique id for an item (used as the map key)
 * @param getFile - The Blob or File to create an object URL for
 * @returns A record of id → object URL
 *
 * @example
 * const getId = (item: QueueItem) => item.id;
 * const getFile = (item: QueueItem) => item.file;
 * const urls = useObjectUrlMap(queue, getId, getFile);
 */
export function useObjectUrlMap<T>(
  items: readonly T[],
  getId: (item: T) => string,
  getFile: (item: T) => Blob,
): Record<string, string> {
  const [urlMap, setUrlMap] = useState<Record<string, string>>({});
  // The live id → URL map. Kept in a ref and reconciled in the effect itself,
  // so creating and revoking URLs never happens inside a state updater.
  const urlsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const previousUrls = urlsRef.current;
    const activeIds = new Set(items.map(getId));
    const nextUrls: Record<string, string> = {};
    let hasChanged = false;

    for (const item of items) {
      const id = getId(item);
      const existingUrl = previousUrls[id];
      if (existingUrl) {
        nextUrls[id] = existingUrl;
      } else {
        nextUrls[id] = URL.createObjectURL(getFile(item));
        hasChanged = true;
      }
    }
    for (const [id, url] of Object.entries(previousUrls)) {
      if (!activeIds.has(id)) {
        URL.revokeObjectURL(url);
        hasChanged = true;
      }
    }

    urlsRef.current = nextUrls;
    if (hasChanged) setUrlMap(nextUrls);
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
