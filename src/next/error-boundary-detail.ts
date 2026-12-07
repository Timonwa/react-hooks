/**
 * @description What a Next.js error boundary (`error.tsx`, `global-error.tsx`)
 * should put on screen. Pure, so it runs in the client boundary as-is.
 */

// Minimal ambient declaration — the package doesn't pull in @types/node, and
// bundlers still statically replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

/**
 * `message`: the error's own text, to show as-is. `digest`: an id that only
 * points at the error in the server's logs. `none`: nothing safe to show.
 */
export type ErrorBoundaryDetail =
  | { kind: "message" | "digest"; text: string }
  | { kind: "none" };

function readTextProperty(error: unknown, property: "message" | "digest"): string {
  if (typeof error !== "object" || error === null || !(property in error)) return "";
  const value: unknown = Reflect.get(error, property);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * The one detail worth showing in an error boundary. Takes the boundary's
 * `error` prop as it arrives: Next passes a thrown non-`Error` as-is.
 *
 * - A Server Component's error has its real message only in development; in
 *   production Next replaces it and adds a `digest`, the one thing a person can
 *   quote that the server's logs also contain.
 * - A Client Component's error has no digest and keeps its own message, which
 *   is shown only in development: in production it may be a raw technical
 *   message, and no server log matches it.
 *
 * Reads `NODE_ENV`, not a deploy tier: it's about how Next serialized the
 * error, which follows the build's mode.
 *
 * @example
 * const detail = getErrorBoundaryDetail(error);
 * {detail.kind === "message" && <pre>{detail.text}</pre>}
 * {detail.kind === "digest" && <p>Reference: <code>{detail.text}</code></p>}
 */
export function getErrorBoundaryDetail(error: unknown): ErrorBoundaryDetail {
  const isDevelopment =
    typeof process !== "undefined" && process.env.NODE_ENV === "development";
  if (isDevelopment) {
    const message =
      typeof error === "string" ? error.trim() : readTextProperty(error, "message");
    if (message) return { kind: "message", text: message };
  }
  const digest = readTextProperty(error, "digest");
  return digest ? { kind: "digest", text: digest } : { kind: "none" };
}
