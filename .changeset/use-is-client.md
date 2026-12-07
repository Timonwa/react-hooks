---
"@timonwa/react-hooks": minor
---

Add `useIsClient`, which tells whether the component is rendering in the browser yet. It's `false` on the server and while hydrating, then `true`, so content that only works in the browser renders without a hydration mismatch.

See the [useIsClient docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-is-client.md).
