# useTimeout

[← All hooks](../README.md)

Runs a callback once after a delay, with `null` to hold it off.

```ts
useTimeout(
  callback: () => void,
  delayMs: number | null, // null: no timer
): () => void             // cancel
```

`callback` runs once, `delayMs` milliseconds after the timer is set. Pass `null` to hold it off. Changing the delay, or going from `null` to a number, starts the wait again. A new `callback` closure on each render doesn't restart it. The returned `cancel()` stops a pending timer, for when the user acts first.

A negative delay, such as a deadline that has already passed, runs the callback straight away. Browsers fire a `setTimeout` longer than about 24.8 days immediately. The hook waits out longer delays correctly, measured against the clock.

**Accessibility.** When a timer changes what's on screen without the user acting, such as a redirect, say so first in a live region. For a redirect, offer a way to go now and a way to stay. WCAG 2.2.1 asks that the user can turn off, adjust or extend a time limit.

The following indicator shows "Loading" only when loading takes longer than 300 milliseconds, so quick loads don't flash it:

```tsx
import { useEffect, useState } from "react";
import { useTimeout } from "@timonwa/react-hooks";

export function LoadingIndicator({ isLoading }: { isLoading: boolean }) {
  const [isSlow, setIsSlow] = useState(false);
  useTimeout(() => setIsSlow(true), isLoading ? 300 : null);

  useEffect(() => {
    if (!isLoading) setIsSlow(false);
  }, [isLoading]);

  return <p role="status">{isLoading && isSlow ? "Loading" : ""}</p>;
}
```

The following notice announces a redirect after saving, with a button to go now and a toggle that stops the timer:

```tsx
import { useState } from "react";
import { useTimeout } from "@timonwa/react-hooks";

type SaveRedirectProps = { isSaved: boolean; goToDashboard: () => void };

export function SaveRedirect({ isSaved, goToDashboard }: SaveRedirectProps) {
  const [isStaying, setIsStaying] = useState(false);
  const cancel = useTimeout(goToDashboard, isSaved && !isStaying ? 5000 : null);

  let message = "";
  if (isSaved) {
    message = isStaying
      ? "Saved. You're staying on this page."
      : "Saved. Going to your dashboard in 5 seconds.";
  }

  return (
    <>
      <p role="status">{message}</p>
      {isSaved && (
        <>
          <button
            type="button"
            onClick={() => {
              cancel();
              goToDashboard();
            }}
          >
            Go to dashboard now
          </button>
          <button
            type="button"
            aria-pressed={isStaying}
            onClick={() => setIsStaying((wasStaying) => !wasStaying)}
          >
            Stay on this page
          </button>
        </>
      )}
    </>
  );
}
```
