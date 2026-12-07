# useCanShareNatively

[← All hooks](../README.md)

Whether to offer the device's own share sheet instead of a share option of your own.

```ts
useCanShareNatively(data?: ShareData): boolean
```

The hook returns `true` only on a touch device (`(pointer: coarse)`) whose browser has `navigator.share`. Pass `data` to also check that payload with `navigator.canShare`, because some browsers reject certain payloads, such as files. Desktop browsers that have the API still get `false`: users there expect a copy-link button or share menu of your own. The hook returns `false` on the server and while hydrating, then the real answer.

`navigator.share()` rejects when the user closes the share sheet, with an `AbortError`. Catch it, and treat that case as a cancel rather than a failure.

For the fallback, [`useCopyFeedback`](../files/use-copy-feedback.md) copies the link and shows a "Copied" state.

**Accessibility.** The share sheet is the device's own UI, so there's nothing to wire up for it. Announce the fallback's result through a live region that's already on the page.

The following button opens the share sheet where the device has one, and copies the link everywhere else:

```tsx
import { useState } from "react";
import { useCanShareNatively, useCopyFeedback } from "@timonwa/react-hooks";

type ShareButtonProps = { title: string; url: string };

export function ShareButton({ title, url }: ShareButtonProps) {
  const canShare = useCanShareNatively({ title, url });
  const { copy, isCopied } = useCopyFeedback();
  const [error, setError] = useState("");

  const share = async () => {
    setError("");
    if (!canShare) {
      const isSaved = await copy(url);
      if (!isSaved) setError("Couldn't copy the link. Copy it from the address bar.");
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch (shareError) {
      // AbortError means the user closed the sheet, which isn't a failure.
      if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      setError("Couldn't open the share sheet.");
    }
  };

  return (
    <>
      <button type="button" onClick={() => void share()}>
        {canShare ? "Share" : "Copy link"}
      </button>
      <span role="status">{isCopied() ? "Link copied" : error}</span>
    </>
  );
}
```
