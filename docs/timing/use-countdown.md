# useCountdown

[← All hooks](../README.md)

Ticks from N seconds down to 0, with an `M:SS` label.

```ts
useCountdown(durationSeconds: number): {
  remaining: number;   // seconds left, 0 when idle
  formatted: string;   // "M:SS", e.g. "1:05"
  isActive: boolean;   // remaining > 0
  start: () => void;   // (re)start from durationSeconds
}
```

Counts down once per second from `durationSeconds` to 0. Call `start()` to kick it off (or restart it); it begins idle. It's measured against the clock rather than by counting timer ticks — browsers slow timers in background tabs, so a tick count would still show "Resend in 0:30" long after the wait ended — and a tab coming back re-reads the clock at once.

Don't put `formatted` inside an `aria-live` region: it would be announced every second. Announce the start and the end instead, and keep the button's own label up to date. The classic use is a resend-code cooldown:

```tsx
const { formatted, isActive, start } = useCountdown(60);

<button onClick={() => { resendCode(); start(); }} disabled={isActive}>
  {isActive ? `Resend in ${formatted}` : "Resend code"}
</button>;
```
