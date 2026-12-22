/**
 * @description Page-numbered list state — page, limit, sort, search, filters —
 * kept in the URL, for backends that page by number or offset (typically
 * built by another team). The Server Component reads the same params with
 * `parsePagedListParams` from `@timonwa/react-hooks/next/server`.
 *
 * @param options - Defaults, the filter keys this list owns and their defaults, history mode, a shared transition, and `toQuery` for the API's own param names
 * @returns `{ params, actions, queryString, isDirty, isPending, filterSettings }`
 *
 * @example
 * const toSkipTake: PagedListQueryMapper = (params) => ({ skip: (params.page - 1) * params.limit, take: params.limit, search: params.search, ...params.filters });
 * const { params, actions, queryString } = usePagedListParams({ defaultLimit: 20, toQuery: toSkipTake });
 * const { data } = useQuery({ queryKey: ["users", queryString], queryFn: () => fetchUsers(queryString) });
 */

"use client";

import { useMemo } from "react";
import {
  areFiltersEqual,
  type ListParamOptions,
  readFilters,
  resolveListParamDefaults,
} from "./list-params.js";
import {
  buildPagedListQueryString,
  DEFAULT_PAGED_LIST_CONFIG,
  PAGED_LIST_RESERVED_KEYS,
  type PagedListParams,
  type PagedListQueryMapper,
  parsePagedListSearchParams,
} from "./paged-list-params.js";
import {
  type CommonListActions,
  type ListFilterSettings,
  type ListUrlOptions,
  useListUrl,
} from "./use-list-url.js";

const FIRST_PAGE = { page: "" };

export type UsePagedListParamsOptions<TFilterKey extends string = string> =
  ListParamOptions<TFilterKey> &
    ListUrlOptions<TFilterKey> & {
      /** Maps list state to the API's param names (default: `page` and `limit`). Pass a stable, module-level function. */
      toQuery?: PagedListQueryMapper<TFilterKey>;
    };

export type PagedListActions<TFilterKey extends string = string> =
  CommonListActions<TFilterKey> & {
    /** 1-based; page 1 leaves the URL. */
    setPage(page: number): void;
  };

export type UsePagedListParamsResult<TFilterKey extends string = string> = {
  params: PagedListParams<TFilterKey>;
  actions: PagedListActions<TFilterKey>;
  /** The query string to send the API, from `buildPagedListQueryString`. */
  queryString: string;
  /** True when anything but the page differs from the list's defaults. */
  isDirty: boolean;
  isPending: boolean;
  filterSettings: ListFilterSettings<TFilterKey>;
};

export function usePagedListParams<TFilterKey extends string = string>(
  options: UsePagedListParamsOptions<TFilterKey> = {},
): UsePagedListParamsResult<TFilterKey> {
  const defaults = resolveListParamDefaults(options, DEFAULT_PAGED_LIST_CONFIG);
  const { filterKeys = [], filterDefaults, noFilterValue, toQuery } = options;
  const { searchParamsString, isPending, update, commonActions, filterSettings } =
    useListUrl({
      options,
      defaults,
      reservedKeys: PAGED_LIST_RESERVED_KEYS,
      filterKeys,
      firstPage: FIRST_PAGE,
    });

  const filterKeysKey = filterKeys.join(",");
  const filterDefaultsKey = JSON.stringify(filterDefaults ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key strings stand in for their objects.
  const parseOptions: ListParamOptions<TFilterKey> = useMemo(
    () => ({ ...defaults, filterKeys, filterDefaults, noFilterValue }),
    [
      defaults.defaultLimit,
      defaults.maxLimit,
      defaults.defaultSortBy,
      defaults.defaultSortOrder,
      filterKeysKey,
      filterDefaultsKey,
      noFilterValue,
    ],
  );

  const params = useMemo(
    () =>
      parsePagedListSearchParams(new URLSearchParams(searchParamsString), parseOptions),
    [searchParamsString, parseOptions],
  );
  const defaultFilters = useMemo(
    () => readFilters(new URLSearchParams(), parseOptions, PAGED_LIST_RESERVED_KEYS),
    [parseOptions],
  );

  const actions: PagedListActions<TFilterKey> = useMemo(
    () => ({
      ...commonActions,
      // NaN (an empty number field) means the first page, not a broken URL.
      setPage: (page) => update({ page: Math.max(1, Math.trunc(page) || 1) }),
    }),
    [commonActions, update],
  );

  const queryString = useMemo(
    () => buildPagedListQueryString(params, toQuery),
    [params, toQuery],
  );

  const isDirty =
    params.limit !== defaults.defaultLimit ||
    params.sortBy !== defaults.defaultSortBy ||
    params.sortOrder !== defaults.defaultSortOrder ||
    params.search !== "" ||
    !areFiltersEqual(params.filters, defaultFilters);

  return { params, actions, queryString, isDirty, isPending, filterSettings };
}
