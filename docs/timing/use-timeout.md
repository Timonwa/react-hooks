# useTimeout

[← All hooks](../README.md)

Runs a callback once after a delay, with `null` to hold it off.

```ts
useTimeout(
  callback: () => void,
  delayMs: number | null, // null: no timer
): () => void             // cancel
```

Runs `callback` once, `delayMs` after the timer is set. Pass `null` to hold it off; changing the delay, or going from `null` to a number, starts the wait again. A new `callback` closure on each render doesn't restart it. The returned `cancel()` stops a pending timer, for when the user acts first.

A negative delay — a deadline that has already passed — runs straight away. Delays longer than the browser's timer limit (about 24.8 days, past which `setTimeout` fires immediately) are waited out correctly, measured against the clock.

```tsx
// Show the spinner only if loading takes longer than 300 ms, so quick loads don't flash it
const [isSlow, setIsSlow] = useState(false);
useTimeout(() => setIsSlow(true), isLoading ? 300 : null);
useEffect(() => { if (!isLoading) setIsSlow(false); }, [isLoading]);

// Redirect after a pause, with a button to go now
const router = useRouter();
const cancel = useTimeout(() => router.push("/dashboard"), 3000);
<button onClick={() => { cancel(); router.push("/dashboard"); }}>Continue</button>;

// Re-render when a download link expires
useTimeout(() => setIsExpired(true), expiresAt - Date.now());
```

**Accessibility.** When a timer changes what's on screen without the user doing anything — a redirect, an expiry — say so first, in text or a polite live region, and for a redirect offer a button to go now. WCAG 2.2.1 asks that time limits can be turned off, adjusted or extended where the user is in the middle of something.
