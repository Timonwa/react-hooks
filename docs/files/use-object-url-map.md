# useObjectUrlMap

[← All hooks](../README.md)

Object URLs for a dynamic list, created and revoked as items come and go.

```ts
useObjectUrlMap<T>(
  items: T[],
  getId: (item: T) => string,
  getFile: (item: T) => Blob,
): Record<string, string> // id → object URL
```

Maintains a map of object URLs for a **dynamic list** of files — creates a URL when an item first appears, revokes it when the item leaves the list, and revokes everything on unmount. Safe for upload queues and other lists where items are added and removed over time. Pass stable (module-level or memoized) `getId` / `getFile` accessors so the reconciliation effect only re-runs when `items` actually changes.

```tsx
const getId = (item: QueueItem) => item.id;
const getFile = (item: QueueItem) => item.file;

function UploadQueue({ queue }: { queue: QueueItem[] }) {
  const urls = useObjectUrlMap(queue, getId, getFile);
  return queue.map((item) => <img key={item.id} src={urls[item.id]} alt="" />);
}
```
