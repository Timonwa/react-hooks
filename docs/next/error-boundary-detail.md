# getErrorBoundaryDetail

[← All hooks](../README.md)

The one detail a Next.js error page can safely show: the error's message in development, or a reference code in production.

Call it in an error boundary (`error.tsx` or `global-error.tsx`) with the `error` prop as it arrives. Import it from `@timonwa/react-hooks/next`.

## Signature

The function takes the thrown value, whatever its type, and returns which detail to show:

```ts
function getErrorBoundaryDetail(error: unknown): ErrorBoundaryDetail;

type ErrorBoundaryDetail =
  { kind: "message" | "digest"; text: string } | { kind: "none" };
```

Each `kind` means:

| `kind`      | `text` holds                                           | What to show                                                                              |
| ----------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `"message"` | The error's own message. Only returned in development. | The message, as it is.                                                                    |
| `"digest"`  | The digest Next.js attached to a server error.         | The digest as a reference to quote to support, because your server logs hold the same id. |
| `"none"`    | Nothing.                                               | Only your own text, such as "Something went wrong".                                       |

## What it returns

Next.js passes different things to an error boundary depending on where the error was thrown and how the app was built:

| Thrown in          | Development | Production                                                                                                 |
| ------------------ | ----------- | ---------------------------------------------------------------------------------------------------------- |
| A Server Component | `message`   | `digest`. Next.js replaces the real message, which could leak a file path, a URL or a token.               |
| A Client Component | `message`   | `none`. The error has no digest, and its own message may be raw technical text that no server log matches. |

- A thrown value that isn't an `Error` is read safely. In development, a thrown string is returned as the message.
- A blank or missing message falls back to the digest, then to `none`.
- It reads `NODE_ENV`, which follows how the app was built, not where it's deployed. A staging deploy of a production build shows the digest.

## Example

This error page shows the detail and offers a retry. It moves focus to its heading when it appears:

```tsx
// app/dashboard/error.tsx
"use client";
import { getErrorBoundaryDetail } from "@timonwa/react-hooks/next";
import { useEffect, useRef } from "react";

type DashboardErrorProps = { error: unknown; retry: () => void };

export default function DashboardError({ error, retry }: DashboardErrorProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detail = getErrorBoundaryDetail(error);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div>
      <h1 ref={headingRef} tabIndex={-1}>
        Something went wrong
      </h1>
      {detail.kind === "message" && <pre>{detail.text}</pre>}
      {detail.kind === "digest" && (
        <p>
          If it keeps happening, contact support and quote this reference:{" "}
          <code>{detail.text}</code>
        </p>
      )}
      <button type="button" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
```

- `retry` is stable from Next.js 16.3, and fetches and renders the segment again. Earlier versions pass `reset`, which renders again without fetching. Call whichever your version passes.
- `error.tsx` renders inside its layout, so it uses a `<div>` rather than a second `<main>`. Use the heading level the page's own heading would have.
- `global-error.tsx` replaces the root layout, so it renders its own `<html>`, `<body>` and `<main>`.
- A Client Component's error never reaches your server logs. If you use an error-reporting service, report `error` from an effect in the boundary.

## Accessibility

- Move focus to the heading when the error page appears, with `tabIndex={-1}` on it. Otherwise focus stays on the control that failed, or drops to the page, and a screen reader announces nothing.
- Say what happened in the heading, and what to do next: try again, go back, or contact support.
- Show the reference as text the user can select and copy, never only in an image or a tooltip. [`useCopyFeedback`](../files/use-copy-feedback.md) adds a copy button.
