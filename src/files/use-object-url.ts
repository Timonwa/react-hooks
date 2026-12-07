"use client";

import { useEffect, useState } from "react";

/**
 * An object URL for a Blob or File, revoked when the blob changes or the
 * component unmounts, so it never leaks memory — the single-item counterpart
 * of `useObjectUrlMap`. Use it to preview a just-picked file before upload.
 *
 * Render the URL only in `<img>`, `<video>` or `<audio>`: a picked SVG or HTML
 * file opened as a page runs its own script on your origin.
 *
 * @param blob - The Blob or File to create a URL for, or null
 * @returns The object URL, or null while there's no blob (and for the render the blob changes in)
 *
 * @example
 * const previewUrl = useObjectUrl(selectedFile);
 * {previewUrl && <img src={previewUrl} alt={`Preview of ${selectedFile.name}`} />}
 */
export function useObjectUrl(blob: Blob | null): string | null {
  // The URL is kept with the blob it was made for, so a render after the blob
  // changes returns null instead of the previous blob's URL, revoked moments later.
  const [current, setCurrent] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setCurrent({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return blob && current?.blob === blob ? current.url : null;
}
