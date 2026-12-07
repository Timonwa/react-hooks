/**
 * @description Page-numbered list state in the URL — for backends that page by
 * number or offset (typically ones another team builds). One parser and one
 * builder that the Server Component and `usePagedListParams` both run.
 */

import {
  type ListFilters,
  type ListParamDefaults,
  type ListParamOptions,
  type ListSortOrder,
  readFilters,
  readLimit,
  readSortOrder,
  resolveListParamDefaults,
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
export const DEFAULT_PAGED_LIST_CONFIG: ListParamDefaults = {
  defaultLimit: 10,
  maxLimit: 100,
  defaultSortBy: "",
  defaultSortOrder: "desc",
};

export type PagedListParams<TFilterKey extends string = string> = {
  /** 1-based. */
  page: number;
  limit: number;
  /** `""` when unsorted. */
  sortBy: string;
  sortOrder: ListSortOrder;
  search: string;
  filters: ListFilters<TFilterKey>;
};

/** Maps list state to the API's own param names, such as skip/take. */
export type PagedListQueryMapper<TFilterKey extends string = string> = (
  params: PagedListParams<TFilterKey>,
) => Record<string, string | number | undefined>;

/**
 * Reads page-numbered list state from URL search params: reserved keys with
 * defaults and validation applied, and only the filters named in `filterKeys`,
 * with `filterDefaults` filled in and the no-filter value dropped.
 * @example parsePagedListSearchParams(new URLSearchParams("page=3&status=live"), { filterKeys: ["status"] })
 */
export function parsePagedListSearchParams<TFilterKey extends string = string>(
  searchParams: URLSearchParams,
  options: ListParamOptions<TFilterKey> = {},
): PagedListParams<TFilterKey> {
  const resolved = resolveListParamDefaults(options, DEFAULT_PAGED_LIST_CONFIG);
  const rawPage = Number(searchParams.get("page"));
  return {
    page: Number.isInteger(rawPage) && rawPage > 1 ? rawPage : 1,
    limit: readLimit(searchParams.get("limit"), resolved),
    sortBy: searchParams.get("sortBy") || resolved.defaultSortBy,
    sortOrder: readSortOrder(searchParams.get("sortOrder"), resolved.defaultSortOrder),
    search: searchParams.get("search") ?? "",
    // Only `filterKeys` are read, so every key is a TFilterKey.
    filters: readFilters(
      searchParams,
      options,
      PAGED_LIST_RESERVED_KEYS,
    ) as ListFilters<TFilterKey>,
  };
}

/**
 * Parses page-numbered list state from a page's `searchParams` prop, exactly
 * as `usePagedListParams` reads it on the client.
 * @example const params = await parsePagedListParams(searchParams, { defaultLimit: 20 });
 */
export async function parsePagedListParams<TFilterKey extends string = string>(
  searchParams: SearchParamsInput,
  options: ListParamOptions<TFilterKey> = {},
): Promise<PagedListParams<TFilterKey>> {
  return parsePagedListSearchParams(await toUrlSearchParams(searchParams), options);
}

function mapToDefaultQuery<TFilterKey extends string>(
  params: PagedListParams<TFilterKey>,
): Record<string, string | number | undefined> {
  return {
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortBy ? params.sortOrder : undefined,
    search: params.search,
    ...params.filters,
  };
}

/**
 * The query string to send the API. Sends `page` and `limit` by default; pass
 * `toQuery` for an API with its own names.
 * @example buildPagedListQueryString(params, (params) => ({ skip: (params.page - 1) * params.limit, take: params.limit, search: params.search, ...params.filters }))
 */
export function buildPagedListQueryString<TFilterKey extends string = string>(
  params: PagedListParams<TFilterKey>,
  toQuery: PagedListQueryMapper<TFilterKey> = mapToDefaultQuery,
): string {
  return serializeQuery(toQuery(params));
}
