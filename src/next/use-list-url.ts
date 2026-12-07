/**
 * @description The URL machinery both list-param hooks share — navigation in a
 * transition, history mode, defaults kept out of the URL, same-tick updates
 * that don't drop each other, and the actions common to both models. Internal.
 */

"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  type TransitionStartFunction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useTransition,
} from "react";
import {
  FILTER_VALUE_SEPARATOR,
  type ListParamDefaults,
  type ListParamOptions,
  type ListSortOrder,
  NO_FILTER_VALUE,
} from "./list-params.js";

export type ListHistoryMode = "push" | "replace";

export type ListUrlOptions<TFilterKey extends string = string> = Pick<
  ListParamOptions<TFilterKey>,
  "noFilterValue" | "filterDefaults"
> & {
  /** `push` (default) lets Back undo a filter, sort or page; live search always replaces. */
  historyMode?: ListHistoryMode;
  /** A transition shared with the rest of the page, so every part shows the same wait. */
  transition?: readonly [boolean, TransitionStartFunction];
};

export type CommonListActions<TFilterKey extends string = string> = {
  setLimit(limit: number): void;
  setSort(sortBy: string, sortOrder: ListSortOrder): void;
  /** Live search: replaces the history entry so typing never floods it. */
  setSearch(value: string): void;
  /** Submitted search: one history entry the user can back out of. */
  submitSearch(value: string): void;
  setFilter(key: TFilterKey, value: string): void;
  /** Several filters as one change (a date range's two ends), so Back undoes them together. */
  setFilters(values: Readonly<Partial<Record<TFilterKey, string>>>): void;
  /** A multi-choice filter's values (`?status=active,paused`); an empty list means "all". */
  setFilterValues(key: TFilterKey, values: readonly string[]): void;
  /** Clears the search and returns every filter to its default, keeping the sort and page size. */
  clearFilters(): void;
  /** Clears what this list owns; other params in the URL stay. */
  reset(): void;
};

/** How the list maps filter choices to the URL, for controls built on top of it. */
export type ListFilterSettings<TFilterKey extends string = string> = {
  noFilterValue: string;
  filterDefaults: Readonly<Partial<Record<TFilterKey, string>>>;
};

type ListUrlUpdates = Record<string, string | number>;

export function useListUrl({
  options,
  defaults,
  reservedKeys,
  filterKeys,
  firstPage,
}: {
  options: ListUrlOptions;
  defaults: ListParamDefaults;
  reservedKeys: readonly string[];
  filterKeys: readonly string[];
  /** The params that mean "page 1" in this model, cleared on any change to the list. */
  firstPage: ListUrlUpdates;
}) {
  const {
    historyMode = "push",
    noFilterValue = NO_FILTER_VALUE,
    filterDefaults,
    transition,
  } = options;
  const { defaultLimit, defaultSortBy, defaultSortOrder } = defaults;

  const router = useRouter();
  const pathname = usePathname();
  const searchParamsString = useSearchParams().toString();
  const ownTransition = useTransition();
  const [isPending, startTransition] = transition ?? ownTransition;
  // Keyed by the params it was built from, so it invalidates itself once the URL catches up.
  const pendingRef = useRef<{ base: string; query: string } | null>(null);
  // Forgotten once the URL moves on: Back to the base URL would otherwise
  // revive the stale query and bring a backed-out filter back with the next change.
  useEffect(() => {
    if (pendingRef.current && pendingRef.current.base !== searchParamsString) {
      pendingRef.current = null;
    }
  }, [searchParamsString]);

  const navigate = useCallback(
    (query: string, mode: ListHistoryMode) => {
      pendingRef.current = { base: searchParamsString, query };
      // A transition, so the route's Server Components refetch and isPending can
      // drive a loading state. The cast is typedRoutes' documented escape hatch.
      const route = (query ? `${pathname}?${query}` : pathname) as Route;
      startTransition(() => {
        if (mode === "push") router.push(route, { scroll: false });
        else router.replace(route, { scroll: false });
      });
    },
    [router, pathname, searchParamsString, startTransition],
  );

  const update = useCallback(
    (updates: ListUrlUpdates, mode: ListHistoryMode = historyMode) => {
      // Two updates in one tick (set limit, then jump to page 1) would both build
      // on the same captured params and the second would drop the first; the
      // pending query carries forward until the URL catches up.
      const base =
        pendingRef.current?.base === searchParamsString
          ? pendingRef.current.query
          : searchParamsString;
      const nextSearchParams = new URLSearchParams(base);
      for (const [key, value] of Object.entries(updates)) {
        if (value === "" || value === 0) nextSearchParams.delete(key);
        else nextSearchParams.set(key, String(value));
      }
      // Defaults stay out of the URL so it reads clean.
      if (nextSearchParams.get("page") === "1") nextSearchParams.delete("page");
      if (nextSearchParams.get("limit") === String(defaultLimit)) {
        nextSearchParams.delete("limit");
      }
      if (nextSearchParams.get("sortBy") === defaultSortBy)
        nextSearchParams.delete("sortBy");
      if (nextSearchParams.get("sortOrder") === defaultSortOrder) {
        nextSearchParams.delete("sortOrder");
      }
      navigate(nextSearchParams.toString(), mode);
    },
    [
      searchParamsString,
      defaultLimit,
      defaultSortBy,
      defaultSortOrder,
      historyMode,
      navigate,
    ],
  );

  // Compared by content: callers pass these inline, a new identity every render.
  const firstPageKey = JSON.stringify(firstPage);
  const filterKeysKey = filterKeys.join(",");
  const filterDefaultsKey = JSON.stringify(filterDefaults ?? {});

  // biome-ignore lint/correctness/useExhaustiveDependencies: the *Key strings stand in for their objects.
  const commonActions: CommonListActions = useMemo(() => {
    // A filter's default stays out of the URL, so the no-filter value is written instead.
    const getUrlFilterValue = (key: string, value: string) =>
      value === (filterDefaults?.[key] ?? noFilterValue) ? "" : value;
    return {
      setLimit: (limit) => update({ limit, ...firstPage }),
      setSort: (sortBy, sortOrder) => update({ sortBy, sortOrder, ...firstPage }),
      setSearch: (value) => update({ search: value, ...firstPage }, "replace"),
      submitSearch: (value) => update({ search: value, ...firstPage }),
      setFilter: (key, value) =>
        update({ [key]: getUrlFilterValue(key, value), ...firstPage }),
      setFilters: (values) =>
        update({
          ...Object.fromEntries(
            Object.entries(values).map(([key, value]) => [
              key,
              getUrlFilterValue(key, value ?? ""),
            ]),
          ),
          ...firstPage,
        }),
      // Deduplicated, so a double click can't write `active,active`.
      setFilterValues: (key, values) => {
        const joined = [...new Set(values.filter(Boolean))].join(FILTER_VALUE_SEPARATOR);
        update({ [key]: getUrlFilterValue(key, joined || noFilterValue), ...firstPage });
      },
      clearFilters: () =>
        update({
          search: "",
          ...Object.fromEntries(filterKeys.map((key) => [key, ""])),
          ...firstPage,
        }),
      // A drawer's or tab's param isn't a filter; dropping it would close that panel.
      reset: () => {
        const nextSearchParams = new URLSearchParams(searchParamsString);
        for (const key of [...reservedKeys, ...filterKeys]) nextSearchParams.delete(key);
        navigate(nextSearchParams.toString(), historyMode);
      },
    };
  }, [
    update,
    navigate,
    searchParamsString,
    historyMode,
    noFilterValue,
    firstPageKey,
    filterKeysKey,
    filterDefaultsKey,
    reservedKeys,
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: filterDefaultsKey stands in for filterDefaults.
  const filterSettings: ListFilterSettings = useMemo(
    () => ({ noFilterValue, filterDefaults: filterDefaults ?? {} }),
    [noFilterValue, filterDefaultsKey],
  );

  return { searchParamsString, isPending, update, commonActions, filterSettings };
}
