# useIsClient

[← All hooks](../README.md)

Whether the component is rendering in the browser yet, without a hydration mismatch.

```ts
useIsClient(): boolean
```

The hook returns `false` on the server and during hydration, then `true` right after. Use it for anything that must not render on the server. That includes a portal into `document.body`, a value only the browser knows, such as the time zone, and a widget that touches `window` while rendering.

It reads through `useSyncExternalStore` rather than the common `useEffect(() => setIsMounted(true), [])`. The first paint is the same, but there's no extra state update. A component that mounts later on the client gets `true` straight away, instead of rendering once as if it were on the server.

**Accessibility.** Render the same thing on both sides where you can. Content that appears after hydration shifts the layout, and can change under a screen reader that has already read it.

The following note shows the user's own time zone once the browser can report it, and neutral text before that:

```tsx
import { useIsClient } from "@timonwa/react-hooks";

export function TimeZoneNote() {
  const isClient = useIsClient();
  const timeZone = isClient ? Intl.DateTimeFormat().resolvedOptions().timeZone : null;

  return <p>Times are shown in {timeZone ?? "your local time zone"}.</p>;
}
```
