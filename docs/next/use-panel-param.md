# usePanelParam

[← All hooks](../README.md)

A drawer or dialog whose open state is a search param, such as `?album=alb_1`.

The panel survives a refresh and a shared link, and Back closes it. Import the hook from `@timonwa/react-hooks/next`; it needs Next.js 15.1 or later with the App Router.

## Signature

The hook takes the search param that holds the open panel's value:

```ts
function usePanelParam(key: string): UsePanelParamResult;

type UsePanelParamResult = {
  value: string | null;
  isOpen: boolean;
  open: (value?: string) => void;
  close: () => void;
  getHref: (value: string) => Route;
};
```

It returns these fields:

| Field            | What it does                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `value`          | What the URL says is open under `key`, or `null` when nothing is.                                            |
| `isOpen`         | Whether `value` isn't `null`.                                                                                |
| `open(value?)`   | Opens the panel on `value`. Without one it writes `1`, for a panel that's only open or closed (`?import=1`). |
| `close()`        | Closes the panel, going back or replacing the URL as [History](#history) describes.                          |
| `getHref(value)` | The URL that opens `value`, keeping the page's other params. Use it for a real link.                         |

## Wrap it in Suspense

Render the component that calls the hook inside `<Suspense>`. The hook reads `useSearchParams()`, and on a prerendered route Next.js renders everything up to the nearest Suspense boundary in the browser. A production build fails when there's no boundary.

## History

The hook keeps Back working the way the user expects:

- Opening the panel over the page pushes a history entry, so Back closes it.
- Switching what's open, such as the next row's details while the panel shows one, replaces the entry. Back then closes the panel rather than stepping through every row viewed.
- `close()` goes back when the entry behind is this page with the panel closed. Otherwise it replaces the URL without the param, so it never leaves a dead entry behind.
- `close()` replaces when the user arrived on a shared link with the panel open, so Back still leaves the page. It also replaces after a list filter or page changed while the panel was open, so closing doesn't undo that change.

The hook records the panel's entry in `history.state`, beside the router's own keys. So a panel closes the same way whether `open()`, a link to `getHref()` or another `usePanelParam` instance opened it. That holds after Back, Forward or a remount too.

For links, pass `replace={panel.isOpen}` to `<Link>`. A link then pushes when the panel is closed and replaces when it's open, as `open()` does. That matters for links the user can reach while the panel is open: a Next link inside it, or the list beside a non-modal drawer.

Name panel keys so they don't clash with a list's `filterKeys` or the keys it reserves. A list's `reset()` leaves the panel's param alone, because the list doesn't own it.

## Example

This list opens each album in a modal dialog through a real link, which also works when opened in a new tab:

```tsx
"use client";
import { useModalOverlay } from "@timonwa/react-hooks";
import { usePanelParam } from "@timonwa/react-hooks/next";
import Link from "next/link";
import { useRef } from "react";

type Album = { id: string; title: string };

export function AlbumList({ albums }: { albums: Album[] }) {
  const panel = usePanelParam("album");
  const panelRef = useRef<HTMLDivElement>(null);
  useModalOverlay({ open: panel.isOpen, onDismiss: panel.close, panelRef });
  const album = albums.find((item) => item.id === panel.value);

  return (
    <>
      <ul>
        {albums.map((item) => (
          <li key={item.id}>
            <Link href={panel.getHref(item.id)} replace={panel.isOpen} scroll={false}>
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
      {panel.isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="album-title"
          tabIndex={-1}
        >
          <h2 id="album-title">{album?.title ?? "Album not found"}</h2>
          <button type="button" onClick={panel.close}>
            Close
          </button>
        </div>
      )}
    </>
  );
}
```

`scroll={false}` keeps the list where it was, as `open()` does.

## Accessibility

The hook only owns the URL; the panel still needs the dialog behavior:

- Render a modal panel with [`useModalOverlay`](../overlays/use-modal-overlay.md). It moves focus in, keeps Tab inside, makes everything outside the panel inert, closes on Escape and returns focus when the panel closes.
- Pass `close` as its `onDismiss`, so Escape updates the URL the same way the Close button does.
- Give the panel `role="dialog"`, `aria-modal="true"` and an `aria-labelledby` that points at its heading.
- Open the panel from a link or a button the user can reach by keyboard, not from a click on a table row alone.
