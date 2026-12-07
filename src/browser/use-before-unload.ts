/**
 * @description Asks the browser to confirm before the page is reloaded,
 * closed, or left for another site — for unsaved edits, uploads in flight,
 * or anything shown once that would be lost.
 *
 * In-app navigation (a client-side router's links, Back within the app) never
 * fires `beforeunload`; that needs a router-level guard.
 *
 * @param enabled - Whether leaving should be confirmed right now
 *
 * @example
 * useBeforeUnload(form.formState.isDirty);
 */

"use client";

import { useEffect } from "react";

export function useBeforeUnload(enabled: boolean): void {
  useEffect(() => {
    // Attached only while needed: a standing beforeunload listener keeps some
    // browsers from putting the page in the back/forward cache.
    if (!enabled) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older Chromium and Safari only prompt when returnValue is set.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [enabled]);
}
