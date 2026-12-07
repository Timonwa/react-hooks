# useObjectUrl

[← All hooks](../README.md)

An object URL for one Blob or File, revoked when it's no longer needed.

```ts
useObjectUrl(blob: Blob | null): string | null
```

The hook creates the URL with `URL.createObjectURL`, and revokes it when the blob changes or the component unmounts, so previews don't leak memory. It returns `null` while there's no blob. It also returns `null` for the one render in which the blob changes: the new URL arrives a render later, and the old one is never returned after it's revoked.

Use it to preview a file the user has picked before uploading it. For a list of files that changes over time, use [`useObjectUrlMap`](use-object-url-map.md).

Render the URL only in `<img>`, `<video>` or `<audio>`. A picked SVG or HTML file opened as a page, through a link or an `<iframe>`, runs its own script on your origin.

**Accessibility.** Label the file input visibly, and give the preview alt text. For a file the user picked, the file name is a fair alt text.

The following picker previews the chosen photo, with alt text from its file name:

```tsx
import { useId, useState } from "react";
import { useObjectUrl } from "@timonwa/react-hooks";

export function PhotoPicker() {
  const [file, setFile] = useState<File | null>(null);
  const previewUrl = useObjectUrl(file);
  const inputId = useId();

  return (
    <>
      <label htmlFor={inputId}>Profile photo</label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      {file && previewUrl && (
        <img src={previewUrl} alt={`Preview of ${file.name}`} width={96} height={96} />
      )}
    </>
  );
}
```
