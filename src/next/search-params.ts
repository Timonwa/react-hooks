/**
 * @description Reading a Next.js page's `searchParams` prop, whose values are
 * `string | string[] | undefined`. Pure — no "use client" — so Server
 * Components, route handlers and client code can all call it.
 */

/** A page's `searchParams` once awaited. */
export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/**
 * One search param as a single string. A repeated key (`?tag=a&tag=b`) keeps
 * its first value, as the browser's `URLSearchParams.get` does, so the server
 * reads the URL the way the client does.
 * @example getFirstSearchParam(["dsp_1", "dsp_2"]) // "dsp_1"
 * @example getFirstSearchParam(undefined) // undefined
 */
export function getFirstSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * A page's search params turned back into a query string, with its leading
 * `?`, or `""` when there are none — for a redirect that has to keep the URL
 * exactly. Every value of a repeated key is kept, in order, and so are empty
 * values (`?q=`).
 * @example formatSearchParamsQuery({ tag: ["a", "b"], q: "" }) // "?tag=a&tag=b&q="
 * @example redirect(`/sign-in${formatSearchParamsQuery(await searchParams)}`);
 */
export function formatSearchParamsQuery(searchParams: SearchParamsRecord): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const singleValue of Array.isArray(value) ? value : [value]) {
      if (singleValue !== undefined) query.append(key, singleValue);
    }
  }
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}
