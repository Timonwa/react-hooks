# useVisibilityChange

[← All hooks](../README.md)

Callbacks for when the user switches away from the tab and back.

```ts
useVisibilityChange(options: UseVisibilityChangeOptions): void

type UseVisibilityChangeOptions = {
  onVisible?: () => void;
  onHidden?: () => void;
  enabled?: boolean; // default: true
};
```

`onVisible` runs when the tab becomes visible, and `onHidden` when it's hidden, through the Page Visibility API's `visibilitychange` event. A tab is hidden when the user switches to another tab, minimizes the window or locks the phone. Neither callback runs on mount; read `document.visibilityState` for the state at that moment.

The hook reads the latest callbacks on each event, so inline functions don't re-add the listener. With `enabled: false`, it removes the listener.

Use it to refetch when the user comes back instead of polling on a timer, or to pause work nobody can see. To run something on an interval only while the tab is visible, use [`usePollWhileVisible`](../timing/use-poll-while-visible.md).

**Accessibility.** Nothing to wire up.

The following badge fetches the unread count on mount, and again whenever the user comes back to the tab:

```tsx
import { useCallback, useEffect, useState } from "react";
import { useVisibilityChange } from "@timonwa/react-hooks";

type UnreadCountProps = { fetchUnreadCount: () => Promise<number> };

export function UnreadCount({ fetchUnreadCount }: UnreadCountProps) {
  const [count, setCount] = useState<number | null>(null);

  const refresh = useCallback(() => {
    fetchUnreadCount().then(setCount, () => setCount(null));
  }, [fetchUnreadCount]);

  useEffect(refresh, [refresh]);
  useVisibilityChange({ onVisible: refresh });

  return <span>{count === null ? "Messages" : `${count} unread messages`}</span>;
}
```
