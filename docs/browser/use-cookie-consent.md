# useCookieConsent

[← All hooks](../README.md)

Reactive cookie-consent state for any consent platform, via adapters.

```ts
useCookieConsent<C extends string>(
  categories: readonly C[],
  adapter?: CookieConsentAdapter, // default: vanilla-cookieconsent adapter
): Record<C, boolean | null>

interface CookieConsentAdapter {
  readCategory(category: string): boolean | null;
  subscribe(onChange: () => void): () => void;
}

createVanillaCookieConsentAdapter(instance?: { acceptedCategory(category: string): boolean }): CookieConsentAdapter
```

Reactive cookie-consent state for any consent-management platform (CMP). You name the categories — they must match the ones your consent banner is configured with — and the hook returns a live, typed record of them. Every category reads `null` until the CMP has initialised (i.e. on first paint, before its script runs), which lets you distinguish "not yet decided" from an explicit rejection.

```tsx
// vanilla-cookieconsent — works out of the box, no adapter needed
const consent = useCookieConsent(["necessary", "analytics", "marketing"]);

useEffect(() => {
  if (consent.analytics) initAnalytics();
}, [consent.analytics]);
```

If you load vanilla-cookieconsent from the CDN/UMD build, the default adapter finds the `window.CookieConsent` global automatically. If you import the ESM build, pass the module in:

```tsx
import * as CookieConsent from "vanilla-cookieconsent";
import { createVanillaCookieConsentAdapter, useCookieConsent } from "@timonwa/react-hooks";

const adapter = createVanillaCookieConsentAdapter(CookieConsent); // module-level: adapters must be stable references
const consent = useCookieConsent(["necessary", "analytics"], adapter);
```

Any other CMP (OneTrust, Cookiebot, your own banner) plugs in with a two-method adapter:

```tsx
const myCmpAdapter: CookieConsentAdapter = {
  readCategory: (category) => myCmp.isAccepted(category), // return null while the CMP hasn't loaded
  subscribe: (onChange) => {
    myCmp.on("change", onChange);
    return () => myCmp.off("change", onChange);
  },
};

const consent = useCookieConsent(["functional", "performance"], myCmpAdapter);
```

Custom adapters must be **stable references** (module-level or memoized) — the subscription re-wires whenever the adapter identity changes. Inline `categories` arrays are fine; the hook keys off their contents, not their identity.
