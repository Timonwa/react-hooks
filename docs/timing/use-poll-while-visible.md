# usePollWhileVisible

[← All hooks](../README.md)

Runs a callback on an interval, only while the tab is visible.

```ts
usePollWhileVisible(onTick: () => unknown, intervalMs: number, options?: UsePollWhileVisibleOptions): void

type UsePollWhileVisibleOptions = {
  enabled?: boolean;             // default: true
  shouldTickOnVisible?: boolean; // default: false
};
```

`onTick` runs every `intervalMs` milliseconds while the tab is visible. It doesn't run while the tab is hidden, because nobody is there to see fresh data. The first tick comes a full interval after polling starts, so load the first data some other way, such as on the server.

`onTick` may return a promise. The next wait starts once it settles, so a slow request is never overlapped by the next one. A tick that throws or rejects is reported like any uncaught error, through `reportError`, and polling carries on.

The hook reads the tab's visibility live. Polling enabled in a hidden tab waits until the tab is shown. Hiding the tab stops the timer, and showing it starts a fresh interval.

With `shouldTickOnVisible`, a tab coming back ticks at once and then starts the wait over. The user doesn't sit on stale data for a whole interval. That includes a hook that mounted in a hidden tab, which ticks as soon as the tab is first shown.

A new `onTick` closure on each render doesn't restart the clock; a change to `intervalMs`, `enabled` or `shouldTickOnVisible` does. On a server-rendered Next.js page, `onTick` can call `router.refresh()`. To react to the tab being shown or hidden without polling, use [`useVisibilityChange`](../browser/use-visibility-change.md).

**Accessibility.** Content that updates on its own for more than five seconds needs a way to pause it (WCAG 2.2.2); tie `enabled` to a pause control. Don't move focus when new data arrives.

The following count refreshes every 30 seconds while the tab is visible and at once when the user comes back. A toggle pauses it:

```tsx
import { useState } from "react";
import { usePollWhileVisible } from "@timonwa/react-hooks";

type OrderCountProps = {
  initialCount: number;
  fetchOrderCount: () => Promise<number>;
};

export function OrderCount({ initialCount, fetchOrderCount }: OrderCountProps) {
  const [count, setCount] = useState(initialCount);
  const [isPaused, setIsPaused] = useState(false);

  usePollWhileVisible(async () => setCount(await fetchOrderCount()), 30_000, {
    enabled: !isPaused,
    shouldTickOnVisible: true,
  });

  return (
    <section aria-label="Orders">
      <p>{count} orders today</p>
      <button
        type="button"
        aria-pressed={isPaused}
        onClick={() => setIsPaused((wasPaused) => !wasPaused)}
      >
        Pause updates
      </button>
    </section>
  );
}
```
