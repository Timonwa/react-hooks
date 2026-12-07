/**
 * @description Cursor-paginated list state — limit, sort, search, filters,
 * cursor — kept in the URL, for backends that page by cursor (Firestore).
 * The Server Component reads the same params with `parseCursorListParams`
 * from `@timonwa/react-hooks/next/server`.
 *
 * @param options - Defaults, the filter keys this list owns and their defaults, history mode, and an optional shared transition
 * @returns `{ params, actions, queryString, isDirty, isPending, filterSettings }`
 *
 * @example
 * const { params, actions } = useCursorListParams({ filterKeys: ["status"] });
 * <Pager onNext={() => actions.goToNext(page.nextCursor, page.total)} />
 */

"use client";

import { useMemo } from "react";
import {
  buildCursorListQueryString,
  CURSOR_LIST_RESERVED_KEYS,
  type CursorListParams,
  DEFAULT_CURSOR_LIST_CONFIG,
  parseCursorListSearchParams,
} from "./cursor-list-params.js";
import {
  areFiltersEqual,
  type ListParamOptions,
  readFilters,
  resolveListParamDefaults,
} from "./list-params.js";
import {
  type CommonListActions,
  type ListFilterSettings,
  type ListUrlOptions,
  useListUrl,
} from "./use-list-url.js";

// Anything that means "a different list" returns to page 1, which counts afresh.
const FIRST_PAGE = { cursor: "", dir: "", page: "", total: "" };

export type UseCursorListParamsOptions<TFilterKey extends string = string> =
  ListParamOptions<TFilterKey> & ListUrlOptions<TFilterKey>;

export type CursorListActions<TFilterKey extends string = string> =
  CommonListActions<TFilterKey> & {
    goToFirst(): void;
    /** `total` is what the showing page reported, carried so the API needn't count again. */
    goToLast(total?: number): void;
    goToNext(cursor: string | null, total?: number): void;
    goToPrevious(cursor: string | null, total?: number): void;
  };

export type UseCursorListParamsResult<TFilterKey extends string = string> = {
  params: CursorListParams<TFilterKey>;
  actions: CursorListActions<TFilterKey>;
  /** The query string to send the API, from `buildCursorListQueryString`. */
  queryString: string;
  /** True when anything but the page differs from the list's defaults. */
  isDirty: boolean;
  isPending: boolean;
  filterSettings: ListFilterSettings<TFilterKey>;
};

export function useCursorListParams<TFilterKey extends string = string>(
  options: UseCursorListParamsOptions<TFilterKey> = {},
): UseCursorListParamsResult<TFilterKey> {
  const defaults = resolveListParamDefaults(options, DEFAULT_CURSOR_LIST_CONFIG);
  const { filterKeys = [], filterDefaults, noFilterValue } = options;
  const { searchParamsString, isPending, update, commonActions, filterSettings } =
    useListUrl({
      options,
      defaults,
      reservedKeys: CURSOR_LIST_RESERVED_KEYS,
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
      parseCursorListSearchParams(new URLSearchParams(searchParamsString), parseOptions),
    [searchParamsString, parseOptions],
  );
  const defaultFilters = useMemo(
    () => readFilters(new URLSearchParams(), parseOptions, CURSOR_LIST_RESERVED_KEYS),
    [parseOptions],
  );

  const actions: CursorListActions<TFilterKey> = useMemo(
    () => ({
      ...commonActions,
      goToFirst: () => update(FIRST_PAGE),
      goToLast: (total) =>
        update({ cursor: "", dir: "last", page: "", total: total ?? "" }),
      goToNext: (cursor, total) => {
        if (cursor)
          update({ cursor, dir: "forward", page: params.page + 1, total: total ?? "" });
      },
      goToPrevious: (cursor, total) => {
        if (cursor)
          update({
            cursor,
            dir: "back",
            page: Math.max(1, params.page - 1),
            total: total ?? "",
          });
      },
    }),
    [commonActions, update, params.page],
  );

  const queryString = useMemo(() => buildCursorListQueryString(params), [params]);

  const isDirty =
    params.limit !== defaults.defaultLimit ||
    params.sortBy !== defaults.defaultSortBy ||
    params.sortOrder !== defaults.defaultSortOrder ||
    params.search !== "" ||
    !areFiltersEqual(params.filters, defaultFilters);

  return { params, actions, queryString, isDirty, isPending, filterSettings };
}
