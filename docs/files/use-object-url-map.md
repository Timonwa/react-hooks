# useObjectUrlMap

[← All hooks](../README.md)

Object URLs for a changing list of files, created and revoked as items come and go.

```ts
useObjectUrlMap<T>(
  items: readonly T[],
  getId: (item: T) => string,
  getFile: (item: T) => Blob,
): Record<string, string> // id → object URL
```

The hook creates a URL when an item's id first appears in `items`, and revokes it when that id leaves the list. It revokes every URL on unmount. Items that stay in the list keep their URL, so their previews don't reload as other items come and go. A new item's URL arrives a render after the item does, so `urls[id]` is `undefined` until then.

Define `getId` and `getFile` at module level, or memoize them. The hook then reconciles only when `items` changes.

It's the list counterpart of [`useObjectUrl`](use-object-url.md), for upload queues and other lists where files are added and removed over time.

Render the URLs only in `<img>`, `<video>` or `<audio>`. A picked SVG or HTML file opened as a page, through a link or an `<iframe>`, runs its own script on your origin.

**Accessibility.** Give each preview alt text. For a file the user picked, the file name is a fair alt text.

The following queue shows a thumbnail for each file waiting to upload:

```tsx
import { useObjectUrlMap } from "@timonwa/react-hooks";

type QueuedUpload = { id: string; file: File };

const getId = (upload: QueuedUpload) => upload.id;
const getFile = (upload: QueuedUpload) => upload.file;

export function UploadQueue({ uploads }: { uploads: readonly QueuedUpload[] }) {
  const urls = useObjectUrlMap(uploads, getId, getFile);

  return (
    <ul aria-label="Files to upload">
      {uploads.map((upload) => {
        const url = urls[upload.id];
        return (
          <li key={upload.id}>
            {url && (
              <img
                src={url}
                alt={`Preview of ${upload.file.name}`}
                width={64}
                height={64}
              />
            )}
            {upload.file.name}
          </li>
        );
      })}
    </ul>
  );
}
```
