/**
 * @description Cursor-paginated list state in the URL — for backends that page
 * by cursor (Firestore). One parser and one builder that the Server Component
 * and `useCursorListParams` both run, so the two sides can't drift.
 */

import {
  type ListParamConfig,
  type ListSortOrder,
  type ResolvedListParamConfig,
  readFilters,
  readLimit,
  readSortOrder,
  resolveListParamConfig,
  type SearchParamsInput,
  serializeQuery,
  toUrlSearchParams,
} from "./list-params.js";

export const CURSOR_LIST_RESERVED_KEYS = [
  "limit",
  "sortBy",
  "sortOrder",
  "search",
  "cursor",
  "dir",
  "page",
  "total",
] as const;

export const CURSOR_DIRECTIONS = ["forward", "back", "last"] as const;
export type CursorDirection = (typeof CURSOR_DIRECTIONS)[number];

export const DEFAULT_CURSOR_LIST_CONFIG: ResolvedListParamConfig = {
  defaultLimit: 10,
  maxLimit: 50,
  defaultSortBy: "createdAt",
  defaultSortOrder: "desc",
};

export type CursorListParams = {
  limit: number;
  sortBy: string;
  sortOrder: ListSortOrder;
  search: string;
  /** Opaque cursor token from a prior response. */
  cursor: string;
  /** `""` on the first page. */
  dir: CursorDirection | "";
  /** 1-based page the cursor landed on — display only; the API pages by cursor. */
  page: number;
  /** The total the first page reported, carried so later pages needn't count again. */
  total?: number;
  filters: Record<string, string>;
};

function isCursorDirection(value: string): value is CursorDirection {
  return (CURSOR_DIRECTIONS as readonly string[]).includes(value);
}

/**
 * Reads cursor list state from URL search params: reserved keys with defaults
 * and validation applied, and only the filters named in `filterKeys`.
 * @example parseCursorListSearchParams(new URLSearchParams("status=live"), { filterKeys: ["status"] })
 */
export function parseCursorListSearchParams(
  searchParams: URLSearchParams,
  config: ListParamConfig = {},
): CursorListParams {
  const resolved = resolveListParamConfig(config, DEFAULT_CURSOR_LIST_CONFIG);
  const rawDir = searchParams.get("dir") ?? "";
  const dir = isCursorDirection(rawDir) ? rawDir : "";
  const rawPage = Number(searchParams.get("page"));
  // Without a cursor there is only the first page, whatever the URL claims.
  const page = dir !== "" && Number.isInteger(rawPage) && rawPage > 1 ? rawPage : 1;
  const rawTotal = searchParams.get("total");
  const total = rawTotal === null || rawTotal === "" ? Number.NaN : Number(rawTotal);

  return {
    limit: readLimit(searchParams.get("limit"), resolved),
    sortBy: searchParams.get("sortBy") || resolved.defaultSortBy,
    sortOrder: readSortOrder(searchParams.get("sortOrder"), resolved.defaultSortOrder),
    search: searchParams.get("search") ?? "",
    cursor: searchParams.get("cursor") ?? "",
    dir,
    page,
    ...(dir !== "" && Number.isInteger(total) && total >= 0 ? { total } : {}),
    filters: readFilters(searchParams, config.filterKeys, CURSOR_LIST_RESERVED_KEYS),
  };
}

/**
 * Parses cursor list state from a page's `searchParams` prop, exactly as
 * `useCursorListParams` reads it on the client.
 * @example const params = await parseCursorListParams(searchParams, { filterKeys: ["status"] });
 */
export async function parseCursorListParams(
  searchParams: SearchParamsInput,
  config: ListParamConfig = {},
): Promise<CursorListParams> {
  return parseCursorListSearchParams(await toUrlSearchParams(searchParams), config);
}

/**
 * The query string to send the API — defaults spelled out, empty values
 * omitted, filters appended. The display `page` is left out.
 * @example buildCursorListQueryString(params) // "limit=10&sortBy=createdAt&sortOrder=desc&status=live"
 */
export function buildCursorListQueryString(params: CursorListParams): string {
  return serializeQuery({
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    search: params.search,
    cursor: params.cursor,
    dir: params.dir,
    total: params.total,
    ...params.filters,
  });
}
