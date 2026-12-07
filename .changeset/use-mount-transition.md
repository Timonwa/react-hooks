---
"@timonwa/react-hooks": minor
---

**Renamed**: `useMountTransition` returns `isMounted`, `isShown` and `onTransitionEnd` instead of `mounted`, `shown` and `handleTransitionEnd`. Rename them where you destructure the result. Its option and result types are exported as `UseMountTransitionOptions` and `UseMountTransitionResult`.

See the [useMountTransition docs](https://github.com/Timonwa/react-hooks/blob/main/docs/overlays/use-mount-transition.md).
