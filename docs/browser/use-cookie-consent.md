# useCookieConsent

[← All hooks](../README.md)

Live cookie-consent state for any consent platform, through a small adapter.

```ts
useCookieConsent<C extends string>(
  categories: readonly C[],
  adapter?: CookieConsentAdapter, // default: the vanilla-cookieconsent adapter
): UseCookieConsentResult<C>

type UseCookieConsentResult<C extends string> = Record<C, boolean | null>;

type CookieConsentAdapter = {
  readCategory(category: string): boolean | null; // null while the platform hasn't initialized
  subscribe(onChange: () => void): () => void;    // returns the unsubscribe function
};

createVanillaCookieConsentAdapter(instance?: { acceptedCategory(category: string): boolean }): CookieConsentAdapter
```

You name the categories, and the hook returns a record with one entry per category. The names must match the ones your consent banner is configured with. Each entry is `true` (accepted), `false` (rejected) or `null`. It reads `null` on the server, while hydrating and until the consent-management platform (CMP) has initialized. That lets you tell "not decided yet" from an explicit rejection.

The hook reads consent through `useSyncExternalStore`. Every component reading it updates together when the CMP reports a change, and the record keeps its identity while nothing in it changes. An inline `categories` array is fine, because the hook keys on its contents. A custom adapter must be a stable reference, created at module level or memoized: a new adapter object re-subscribes.

The default adapter reads vanilla-cookieconsent and re-reads on its `cc:onConsent` and `cc:onChange` events. With the CDN or UMD build, it finds the `window.CookieConsent` global on its own. With the ESM build, pass the module to `createVanillaCookieConsentAdapter`.

**Accessibility.** Nothing to wire up: the hook only reads consent, and the banner is your CMP's own UI.

The following component loads analytics once the user has accepted that category, using the default adapter:

```tsx
import { useEffect } from "react";
import { useCookieConsent } from "@timonwa/react-hooks";

type AnalyticsLoaderProps = { loadAnalytics: () => void };

export function AnalyticsLoader({ loadAnalytics }: AnalyticsLoaderProps) {
  const consent = useCookieConsent(["necessary", "analytics"]);

  useEffect(() => {
    if (consent.analytics) loadAnalytics();
  }, [consent.analytics, loadAnalytics]);

  return null;
}
```

With the ESM build of vanilla-cookieconsent, create the adapter once at module level and pass it to the hook:

```tsx
import * as CookieConsent from "vanilla-cookieconsent";
import {
  createVanillaCookieConsentAdapter,
  useCookieConsent,
} from "@timonwa/react-hooks";

const consentAdapter = createVanillaCookieConsentAdapter(CookieConsent);

export function useAnalyticsConsent(): boolean | null {
  return useCookieConsent(["analytics"], consentAdapter).analytics;
}
```

Any other CMP, such as OneTrust, Cookiebot or your own banner, plugs in with a two-method adapter. The following factory builds one from a CMP whose API has the shape in `ConsentPlatform`:

```tsx
import type { CookieConsentAdapter } from "@timonwa/react-hooks";

type ConsentPlatform = {
  isLoaded(): boolean;
  isAccepted(category: string): boolean;
  on(event: "change", listener: () => void): void;
  off(event: "change", listener: () => void): void;
};

export function createConsentAdapter(platform: ConsentPlatform): CookieConsentAdapter {
  return {
    readCategory: (category) =>
      platform.isLoaded() ? platform.isAccepted(category) : null,
    subscribe: (onChange) => {
      platform.on("change", onChange);
      return () => platform.off("change", onChange);
    },
  };
}
```

Call the factory once at module level, then pass its adapter as the second argument: `useCookieConsent(["functional", "performance"], consentAdapter)`.
