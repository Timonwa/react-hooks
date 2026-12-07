/**
 * @description What a Next.js error boundary (`error.tsx`, `global-error.tsx`)
 * should put on screen. Pure, so it runs in the client boundary as-is.
 */

// Minimal ambient declaration — the package doesn't pull in @types/node, and
// bundlers still statically replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

export type ErrorBoundaryDetail = {
  /** The text to show, or undefined when there's nothing safe to show. */
  value: string | undefined;
  /** True when `value` is the error itself; false when it's a digest that only points at one. */
  isMessage: boolean;
};

/**
 * The one detail worth showing in an error boundary. Next passes the real
 * `message` in development but replaces it with a `digest` in production,
 * because a message can carry a path, a URL or a token. So in development the
 * message is the answer, and in production the digest is the only thing a
 * person can quote that the server's logs also contain.
 *
 * Reads `NODE_ENV`, not a deploy tier: it's about how Next serialised the
 * error, which follows the build's mode.
 *
 * @example
 * const detail = getErrorBoundaryDetail(error);
 * {detail.value && (detail.isMessage ? <pre>{detail.value}</pre> : <p>Reference: <code>{detail.value}</code></p>)}
 */
export function getErrorBoundaryDetail(
  error: Error & { digest?: string },
): ErrorBoundaryDetail {
  const isDevelopment =
    typeof process !== "undefined" && process.env.NODE_ENV === "development";
  // A thrown non-Error can arrive without a message.
  const message = isDevelopment ? (error.message ?? "").trim() : "";
  return message
    ? { value: message, isMessage: true }
    : { value: error.digest || undefined, isMessage: false };
}
