# usePollWhileVisible

[← All hooks](../README.md)

Runs a callback on an interval, only while the tab is visible.

```ts
usePollWhileVisible(
  onTick: () => unknown,
  intervalMs: number,
  options?: {
    enabled?: boolean;       // default: true
    tickOnVisible?: boolean; // default: false — tick at once when the tab comes back
  },
): void
```

Calls `onTick` every `intervalMs` while the tab is visible, and not at all while it's hidden, since a background tab has nobody to show fresh data to. `onTick` may return a promise: the next wait starts once it settles, so a slow request is never overlapped by the next one. A tick that throws or rejects is reported like any uncaught error (`reportError`) and polling carries on. With `tickOnVisible`, a tab coming back ticks straight away and the wait starts over, so the reader never sits on stale data for a whole interval. A new `onTick` closure each render doesn't restart the clock.

```tsx
const router = useRouter();
usePollWhileVisible(() => router.refresh(), 30_000, { tickOnVisible: true });
```
