---
"@timonwa/react-hooks": minor
---

Add `getErrorBoundaryDetail` to `@timonwa/react-hooks/next`, which picks the one detail a Next.js error page can safely show. It returns the error's message in development and the digest of a server error in production, which matches your server logs. It returns nothing for a client error in production, whose message could be raw technical text. It accepts any thrown value, not only an `Error`.

See the [getErrorBoundaryDetail docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/error-boundary-detail.md).
