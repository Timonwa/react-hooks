---
"@timonwa/react-hooks": minor
---

Add `useTimeout`, which runs a callback once after a delay. Pass `null` as the delay to hold it off, and call the `cancel` function it returns to stop it early. Delays longer than the browser's timer limit, about 24.8 days, still fire on time.

See the [useTimeout docs](https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-timeout.md).
