# useIsClient

[← All hooks](../README.md)

Whether the component is rendering in the browser yet, without a hydration mismatch.

```ts
useIsClient(): boolean
```

Returns `false` on the server and during hydration, then `true` right after. Use it for anything that must not render on the server: a portal into `document.body`, a value only the browser knows (the user's time zone, a stored preference), or a third-party widget that touches `window` while rendering.

It reads through `useSyncExternalStore` rather than the common `useEffect(() => setMounted(true), [])`. The result is the same on first paint, but there's no extra state update, and a component that mounts later on the client gets `true` straight away instead of rendering once as if it were on the server.

```tsx
function Toast({ message }: { message: string }) {
  const isClient = useIsClient();
  return isClient ? createPortal(<div role="status">{message}</div>, document.body) : null;
}
```

Prefer rendering the same thing on both sides where you can: content that pops in after hydration shifts the layout, and anything a screen reader has already read may change under it.
