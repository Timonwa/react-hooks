/**
 * @description Page-numbered list state in the URL — for backends that page by
 * number or offset (typically ones another team builds). One parser and one
 * builder that the Server Component and `usePagedListParams` both run.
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

export const PAGED_LIST_RESERVED_KEYS = [
  "limit",
  "sortBy",
  "sortOrder",
  "search",
  "page",
] as const;

// No default sort: another team's API may not take one, so none is sent unless set.
export const DEFAULT_PAGED_LIST_CONFIG: ResolvedListParamConfig = {
  defaultLimit: 10,
  maxLimit: 100,
  defaultSortBy: "",
  defaultSortOrder: "desc",
};

export type PagedListParams = {
  /** 1-based. */
  page: number;
  limit: number;
  /** `""` when unsorted. */
  sortBy: string;
  sortOrder: ListSortOrder;
  search: string;
  filters: Record<string, string>;
};

/** Maps list state to the API's own param names, such as skip/take. */
export type PagedListQueryMapper = (
  params: PagedListParams,
) => Record<string, string | number | undefined>;

/**
 * Reads page-numbered list state from URL search params: reserved keys with
 * defaults and validation applied, and only the filters named in `filterKeys`.
 * @example parsePagedListSearchParams(new URLSearchParams("page=3&status=live"), { filterKeys: ["status"] })
 */
export function parsePagedListSearchParams(
  searchParams: URLSearchParams,
  config: ListParamConfig = {},
): PagedListParams {
  const resolved = resolveListParamConfig(config, DEFAULT_PAGED_LIST_CONFIG);
  const rawPage = Number(searchParams.get("page"));
  return {
    page: Number.isInteger(rawPage) && rawPage > 1 ? rawPage : 1,
    limit: readLimit(searchParams.get("limit"), resolved),
    sortBy: searchParams.get("sortBy") || resolved.defaultSortBy,
    sortOrder: readSortOrder(searchParams.get("sortOrder"), resolved.defaultSortOrder),
    search: searchParams.get("search") ?? "",
    filters: readFilters(searchParams, config.filterKeys, PAGED_LIST_RESERVED_KEYS),
  };
}

/**
 * Parses page-numbered list state from a page's `searchParams` prop, exactly
 * as `usePagedListParams` reads it on the client.
 * @example const params = await parsePagedListParams(searchParams, { defaultLimit: 20 });
 */
export async function parsePagedListParams(
  searchParams: SearchParamsInput,
  config: ListParamConfig = {},
): Promise<PagedListParams> {
  return parsePagedListSearchParams(await toUrlSearchParams(searchParams), config);
}

const defaultQueryMapper: PagedListQueryMapper = (params) => ({
  page: params.page,
  limit: params.limit,
  sortBy: params.sortBy,
  sortOrder: params.sortBy ? params.sortOrder : undefined,
  search: params.search,
  ...params.filters,
});

/**
 * The query string to send the API. Sends `page` and `limit` by default; pass
 * `toQuery` for an API with its own names.
 * @example buildPagedListQueryString(params, (p) => ({ skip: (p.page - 1) * p.limit, take: p.limit, search: p.search, ...p.filters }))
 */
export function buildPagedListQueryString(
  params: PagedListParams,
  toQuery: PagedListQueryMapper = defaultQueryMapper,
): string {
  return serializeQuery(toQuery(params));
}
