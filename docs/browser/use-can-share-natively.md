# useCanShareNatively

[← All hooks](../README.md)

Whether to offer the device's own share sheet.

```ts
useCanShareNatively(data?: ShareData): boolean
```

Whether to offer the device's own share sheet: true only on a touch device (`pointer: coarse`) whose browser has `navigator.share`. Pass `data` to also check it with `navigator.canShare`, since some browsers reject certain payloads such as files. Desktop browsers that expose the API get `false`, because people there expect a share menu of copy-link and social buttons instead. `false` on the server and first paint, then the real answer.

```tsx
const canShare = useCanShareNatively();
{canShare ? <button onClick={() => navigator.share({ title, url })}>Share</button> : <ShareMenu url={url} />}
```
