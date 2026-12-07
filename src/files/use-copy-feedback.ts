"use client";

import { copyTextToClipboard } from "@timonwa/app-utilities/browser";
import { useCallback, useEffect, useRef, useState } from "react";

// The key a copy uses when the caller has one button and passes none.
const DEFAULT_COPY_KEY = "single";

export type UseCopyFeedbackResult = {
  /** The key of the last successful copy, while its feedback shows. */
  copiedKey: string | null;
  /** True when the given key (or the default, unkeyed target) was just copied. */
  isCopied: (key?: string) => boolean;
  copy: (text: string, key?: string) => Promise<boolean>;
};

/**
 * A clipboard write plus the brief "Copied" state every copy button repeats.
 * Keyed rather than boolean, so a list can show feedback on the one row that
 * was copied; callers with a single button leave out the key. Returns whether
 * the write succeeded rather than handling failure itself — the clipboard is
 * blocked in insecure contexts, and each caller words that differently.
 *
 * @param feedbackMs - How long `isCopied` stays true after a copy (default: 2000)
 *
 * @example
 * const { copy, isCopied } = useCopyFeedback();
 * const isSaved = await copy(inviteUrl);
 */
export function useCopyFeedback(feedbackMs = 2000): UseCopyFeedbackResult {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimeout(resetTimerRef.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string, key: string = DEFAULT_COPY_KEY): Promise<boolean> => {
      const isSaved = await copyTextToClipboard(text);
      // A copy that resolves after unmount has nothing left to flag.
      if (!isSaved || !isMountedRef.current) return isSaved;
      // One timer at a time: a new copy, even of the same key, restarts the
      // wait instead of being cut short by the earlier copy's timer.
      clearTimeout(resetTimerRef.current);
      setCopiedKey(key);
      resetTimerRef.current = setTimeout(() => setCopiedKey(null), feedbackMs);
      return true;
    },
    [feedbackMs],
  );

  const isCopied = useCallback(
    (key: string = DEFAULT_COPY_KEY) => copiedKey === key,
    [copiedKey],
  );

  return { copiedKey, isCopied, copy };
}
