---
"@timonwa/react-hooks": minor
---

Hooks that take an options object, or return several values in an object, now all export named types for them. You no longer need `Parameters<typeof useClickOutside>` to type a wrapper. The new types include `UseClickOutsideOptions`, `UseEscapeKeyOptions`, `UseActiveSectionOptions`, `UseInViewResult`, `UseVisibilityChangeOptions`, `UsePageTitleResult` and `PageTitleProviderProps`.

Also:

- `useActiveSection` returns the same string literal union as the ids you pass in, rather than `string`.
- `useDebouncedValue`'s second parameter is named `delayMs`, which says its unit. It's positional, so no change is needed.

See the [hooks index](https://github.com/Timonwa/react-hooks/blob/main/docs/README.md).
