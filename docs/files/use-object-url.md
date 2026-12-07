# useObjectUrl

[← All hooks](../README.md)

Object URL for a single Blob/File, revoked on cleanup.

```ts
useObjectUrl(blob: Blob | null): string | null
```

Creates an object URL for a Blob/File and revokes it on cleanup to prevent memory leaks — the single-item counterpart of [`useObjectUrlMap`](use-object-url-map.md). The canonical use is previewing a just-picked file before upload.

```tsx
const [file, setFile] = useState<File | null>(null);
const previewUrl = useObjectUrl(file);

<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />;
{previewUrl && <img src={previewUrl} alt="" />}
```
