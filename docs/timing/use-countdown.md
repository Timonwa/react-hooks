# useCountdown

[← All hooks](../README.md)

Counts down from N seconds to 0, with an `M:SS` label.

```ts
useCountdown(durationSeconds: number): UseCountdownResult

type UseCountdownResult = {
  remainingSeconds: number; // 0 while idle
  formatted: string;        // "M:SS", such as "1:05"
  isActive: boolean;        // remainingSeconds > 0
  start: () => void;        // starts, or restarts, from durationSeconds
};
```

The countdown starts idle, with `remainingSeconds` at 0. Call `start()` to run it from `durationSeconds`, or to restart it from the full duration while it's running. It updates once per second.

It measures against the clock rather than counting timer ticks. Browsers slow timers in background tabs, so a tick count would still show "Resend in 0:30" long after the wait ended. When the tab becomes visible again, the hook re-reads the clock at once.

**Accessibility.** Don't put `formatted` in a live region, because it would be announced every second. Announce the start and the end instead. Keep the button focusable while the countdown runs: mark it `aria-disabled` and ignore presses, rather than setting `disabled`, which drops focus to `<body>`.

The following button resends a code, then waits a minute before it can send another. It announces both moments:

```tsx
import { useState } from "react";
import { useCountdown } from "@timonwa/react-hooks";

type ResendCodeButtonProps = { resendCode: () => Promise<void> };

export function ResendCodeButton({ resendCode }: ResendCodeButtonProps) {
  const { formatted, isActive, start } = useCountdown(60);
  const [result, setResult] = useState<"idle" | "sent" | "failed">("idle");

  const resend = async () => {
    try {
      await resendCode();
      start();
      setResult("sent");
    } catch {
      setResult("failed");
    }
  };

  const messages = {
    idle: "",
    sent: isActive ? "We sent a new code." : "You can ask for another code now.",
    failed: "We couldn't send a new code. Try again.",
  };

  return (
    <>
      <button
        type="button"
        aria-disabled={isActive}
        onClick={isActive ? undefined : () => void resend()}
      >
        {isActive ? `Resend code in ${formatted}` : "Resend code"}
      </button>
      <p role="status">{messages[result]}</p>
    </>
  );
}
```
