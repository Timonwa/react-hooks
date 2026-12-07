---
"@timonwa/react-hooks": minor
---

A component that calls `useCookieConsent` after the page has hydrated now reads the consent on its first render, instead of `null` for one render. The result type is exported as `UseCookieConsentResult`.

See the [useCookieConsent docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-cookie-consent.md).
