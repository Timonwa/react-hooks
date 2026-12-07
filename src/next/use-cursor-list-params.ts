/**
 * @description Cursor-paginated list state — limit, sort, search, filters,
 * cursor — kept in the URL, for backends that page by cursor (Firestore).
 * The Server Component reads the same params with `parseCursorListParams`
 * from `@timonwa/react-hooks/next/server`.
 *
 * @param config - Defaults, the filter keys this list owns, history mode, and an optional shared transition
 * @returns `{ params, actions, queryString, isDirty, isPending }`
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
  DEFAULT_CURSOR_LIST_CONFIG,
  parseCursorListSearchParams,
} from "./cursor-list-params.js";
import { type ListParamConfig, resolveListParamConfig } from "./list-params.js";
import {
  type CommonListActions,
  type ListUrlOptions,
  useListUrl,
} from "./use-list-url.js";

// Anything that means "a different list" returns to page 1, which counts afresh.
const FIRST_PAGE = { cursor: "", dir: "", page: "", total: "" };

export type UseCursorListParamsConfig = ListParamConfig & ListUrlOptions;

export type CursorListActions = CommonListActions & {
  goToFirst(): void;
  /** `total` is what the showing page reported, carried so the API needn't count again. */
  goToLast(total?: number): void;
  goToNext(cursor: string | null, total?: number): void;
  goToPrevious(cursor: string | null, total?: number): void;
};

export function useCursorListParams(config: UseCursorListParamsConfig = {}) {
  const defaults = resolveListParamConfig(config, DEFAULT_CURSOR_LIST_CONFIG);
  const filterKeys = config.filterKeys ?? [];
  const { searchParamsString, isPending, update, commonActions, filterSettings } =
    useListUrl({
      options: config,
      defaults,
      reservedKeys: CURSOR_LIST_RESERVED_KEYS,
      filterKeys,
      firstPage: FIRST_PAGE,
    });

  const filterKeysKey = filterKeys.join(",");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key strings stand in for their objects.
  const params = useMemo(
    () =>
      parseCursorListSearchParams(new URLSearchParams(searchParamsString), {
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

  const actions: CursorListActions = useMemo(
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
    Object.keys(params.filters).length > 0;

  return { params, actions, queryString, isDirty, isPending, filterSettings };
}
