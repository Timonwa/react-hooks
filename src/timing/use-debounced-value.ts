"use client";

import { useEffect, useState } from "react";

/**
 * A debounced copy of `value` that only updates once `delayMs` has passed
 * without `value` changing again — for expensive work driven by fast-changing
 * input, like firing a search request as the user types.
 *
 * @param value - The fast-changing value
 * @param delayMs - Quiet time before the copy updates, in milliseconds (default: 300)
 *
 * @example const debouncedQuery = useDebouncedValue(query, 300);
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
