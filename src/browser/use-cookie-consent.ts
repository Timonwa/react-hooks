"use client";

import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";

export type CookieConsentAdapter = {
  /** Whether a category is currently accepted; `null` while the CMP hasn't initialized. */
  readCategory(category: string): boolean | null;
  /** Start listening for consent changes; returns the unsubscribe function. */
  subscribe(onChange: () => void): () => void;
};

export type UseCookieConsentResult<C extends string> = Record<C, boolean | null>;

type VanillaCookieConsentApi = { acceptedCategory(category: string): boolean };

function isVanillaCookieConsentApi(value: unknown): value is VanillaCookieConsentApi {
  return (
    typeof value === "object" &&
    value !== null &&
    "acceptedCategory" in value &&
    typeof value.acceptedCategory === "function"
  );
}

const CONSENT_EVENTS = ["cc:onConsent", "cc:onChange"] as const;

/**
 * Adapter for vanilla-cookieconsent. Reads accepted categories from the
 * CookieConsent API and re-reads on its `cc:onConsent` and `cc:onChange`
 * events. Pass the instance if you import the ESM build (`import * as
 * CookieConsent from "vanilla-cookieconsent"`); with the CDN or UMD build the
 * global is found automatically.
 */
export function createVanillaCookieConsentAdapter(
  instance?: VanillaCookieConsentApi,
): CookieConsentAdapter {
  const getConsentApi = (): VanillaCookieConsentApi | undefined => {
    if (instance) return instance;
    if (typeof window === "undefined") return undefined;
    const globalApi: unknown = Reflect.get(window, "CookieConsent");
    return isVanillaCookieConsentApi(globalApi) ? globalApi : undefined;
  };

  return {
    readCategory(category) {
      const consentApi = getConsentApi();
      return consentApi ? consentApi.acceptedCategory(category) : null;
    },
    subscribe(onChange) {
      // The events are dispatched as CustomEvents; listen on both window and
      // document so every vanilla-cookieconsent version and build is covered.
      for (const eventName of CONSENT_EVENTS) {
        window.addEventListener(eventName, onChange);
        document.addEventListener(eventName, onChange);
      }
      return () => {
        for (const eventName of CONSENT_EVENTS) {
          window.removeEventListener(eventName, onChange);
          document.removeEventListener(eventName, onChange);
        }
      };
    },
  };
}

const defaultAdapter = createVanillaCookieConsentAdapter();

function buildConsent<C extends string>(
  categories: readonly C[],
  readCategory: (category: C) => boolean | null,
): UseCookieConsentResult<C> {
  // Every category gets an entry, so the record is complete.
  return Object.fromEntries(
    categories.map((category) => [category, readCategory(category)]),
  ) as UseCookieConsentResult<C>;
}

/**
 * Reactive cookie-consent state for any consent-management platform (CMP).
 * You name the categories (they must match the ones your consent banner is
 * configured with) and the hook returns a live record of them; a small
 * adapter tells it how to read and subscribe to your CMP. A
 * vanilla-cookieconsent adapter ships as the default, so that setup needs no
 * configuration; pass your own `CookieConsentAdapter` for any other platform.
 *
 * Every category reads `null` on the server, while hydrating and until the CMP
 * has initialized, which lets callers tell "not yet decided" from an explicit
 * rejection.
 *
 * Custom adapters must be stable references (module-level or memoized): the
 * subscription re-wires whenever the adapter identity changes.
 *
 * @param categories - The consent categories to read
 * @param adapter - How to read and subscribe to your CMP (default: vanilla-cookieconsent)
 *
 * @example
 * // vanilla-cookieconsent (default adapter)
 * const consent = useCookieConsent(["necessary", "analytics", "marketing"]);
 * useEffect(() => { if (consent.analytics) initAnalytics(); }, [consent.analytics]);
 *
 * @example
 * // Any other CMP — supply an adapter
 * const myCmpAdapter: CookieConsentAdapter = {
 *   readCategory: (category) => myCmp.isAccepted(category),
 *   subscribe: (onChange) => myCmp.on("change", onChange),
 * };
 * const consent = useCookieConsent(["functional", "performance"], myCmpAdapter);
 */
export function useCookieConsent<C extends string>(
  categories: readonly C[],
  adapter: CookieConsentAdapter = defaultAdapter,
): UseCookieConsentResult<C> {
  // Keyed on the contents, so an inline `["a", "b"]` literal doesn't re-wire
  // the store every render.
  const categoriesKey = categories.join("\u0000");
  // biome-ignore lint/correctness/useExhaustiveDependencies: categoriesKey stands in for the array's identity
  const stableCategories = useMemo(() => categories, [categoriesKey]);

  const serverConsent = useMemo(
    () => buildConsent(stableCategories, () => null),
    [stableCategories],
  );

  // The last record handed out, reused while every category reads the same,
  // so useSyncExternalStore doesn't see a new object as a change.
  const consentRef = useRef(serverConsent);

  const subscribe = useCallback(
    (onChange: () => void) => adapter.subscribe(onChange),
    [adapter],
  );

  const getSnapshot = useCallback(() => {
    const nextConsent = buildConsent(stableCategories, (category) =>
      adapter.readCategory(category),
    );
    const previousConsent = consentRef.current;
    const isUnchanged =
      Object.keys(previousConsent).length === stableCategories.length &&
      stableCategories.every(
        (category) =>
          category in previousConsent &&
          previousConsent[category] === nextConsent[category],
      );
    if (isUnchanged) return previousConsent;
    consentRef.current = nextConsent;
    return nextConsent;
  }, [adapter, stableCategories]);

  return useSyncExternalStore(subscribe, getSnapshot, () => serverConsent);
}
