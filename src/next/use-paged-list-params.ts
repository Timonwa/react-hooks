/**
 * @description Page-numbered list state — page, limit, sort, search, filters —
 * kept in the URL, for backends that page by number or offset (typically
 * built by another team). The Server Component reads the same params with
 * `parsePagedListParams` from `@timonwa/react-hooks/next/server`.
 *
 * @param config - Defaults, the filter keys this list owns, history mode, a shared transition, and `toQuery` for the API's own param names
 * @returns `{ params, actions, queryString, isDirty, isPending }`
 *
 * @example
 * const toSkipTake: PagedListQueryMapper = (p) => ({ skip: (p.page - 1) * p.limit, take: p.limit, search: p.search, ...p.filters });
 * const { params, actions, queryString } = usePagedListParams({ defaultLimit: 20, toQuery: toSkipTake });
 * const { data } = useQuery({ queryKey: ["users", queryString], queryFn: () => fetchUsers(queryString) });
 */

"use client";

import { useMemo } from "react";
import { type ListParamConfig, resolveListParamConfig } from "./list-params.js";
import {
  buildPagedListQueryString,
  DEFAULT_PAGED_LIST_CONFIG,
  PAGED_LIST_RESERVED_KEYS,
  type PagedListQueryMapper,
  parsePagedListSearchParams,
} from "./paged-list-params.js";
import {
  type CommonListActions,
  type ListUrlOptions,
  useListUrl,
} from "./use-list-url.js";

const FIRST_PAGE = { page: "" };

export type UsePagedListParamsConfig = ListParamConfig &
  ListUrlOptions & {
    /** Maps list state to the API's param names (default: `page` and `limit`). Pass a stable, module-level function. */
    toQuery?: PagedListQueryMapper;
  };

export type PagedListActions = CommonListActions & {
  /** 1-based; page 1 leaves the URL. */
  setPage(page: number): void;
};

export function usePagedListParams(config: UsePagedListParamsConfig = {}) {
  const defaults = resolveListParamConfig(config, DEFAULT_PAGED_LIST_CONFIG);
  const filterKeys = config.filterKeys ?? [];
  const { searchParamsString, isPending, update, commonActions, filterSettings } =
    useListUrl({
      options: config,
      defaults,
      reservedKeys: PAGED_LIST_RESERVED_KEYS,
      filterKeys,
      firstPage: FIRST_PAGE,
    });

  const filterKeysKey = filterKeys.join(",");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key strings stand in for their objects.
  const params = useMemo(
    () =>
      parsePagedListSearchParams(new URLSearchParams(searchParamsString), {
        ...defaults,
        filterKeys,
      }),
    [
      searchParamsString,
      defaults.defaultLimit,
      defaults.maxLimit,
      defaults.defaultSortBy,
      defaults.defaultSortOrder,
      filterKeysKey,
    ],
  );

  const actions: PagedListActions = useMemo(
    () => ({
      ...commonActions,
      setPage: (page) => update({ page: Math.max(1, Math.trunc(page)) }),
    }),
    [commonActions, update],
  );

  const { toQuery } = config;
  const queryString = useMemo(
    () => buildPagedListQueryString(params, toQuery),
    [params, toQuery],
  );

  const isDirty =
    params.limit !== defaults.defaultLimit ||
    params.sortBy !== defaults.defaultSortBy ||
    params.sortOrder !== defaults.defaultSortOrder ||
    params.search !== "" ||
    Object.keys(params.filters).length > 0;

  return { params, actions, queryString, isDirty, isPending, filterSettings };
}
