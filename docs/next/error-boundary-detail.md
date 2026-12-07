# getErrorBoundaryDetail

[← All hooks](../README.md)

The one detail a Next.js error page should show: the error message in development, a reference code in production.

```ts
import { getErrorBoundaryDetail } from "@timonwa/react-hooks/next";

getErrorBoundaryDetail(error: Error & { digest?: string }): {
  value: string | undefined; // what to show, or undefined when nothing is safe to show
  isMessage: boolean;        // true: the error itself; false: a digest that only points at it
}
```

Next passes the real `message` to an error boundary (`error.tsx`, `global-error.tsx`) in development, but replaces it with a `digest` in production, because a message can carry a file path, a URL or a token. So the two are never both worth showing. In development the message tells you what went wrong. In production the digest is the only thing a person can quote that also appears in your server logs, so support can find the real error.

It reads `NODE_ENV`, which follows how the app was built, not which environment it's deployed to: a staging deploy of a production build shows the digest. A blank or missing message falls back to the digest.

```tsx
"use client";
import { getErrorBoundaryDetail } from "@timonwa/react-hooks/next";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const detail = getErrorBoundaryDetail(error);
  return (
    <main>
      <h1>Something went wrong</h1>
      {detail.value &&
        (detail.isMessage ? (
          <pre>{detail.value}</pre>
        ) : (
          <p>
            If it keeps happening, contact support with this reference: <code>{detail.value}</code>
          </p>
        ))}
      <button onClick={reset}>Try again</button>
    </main>
  );
}
```

**Accessibility.** Give the error page a real heading so screen-reader users land on what happened, and say what to do next — try again, go back, or contact support. Show the reference as text people can select and copy (pair it with [`useCopyFeedback`](../files/use-copy-feedback.md) for a copy button), never only in an image or a tooltip.
