/**
 * @description Everything a list or table's controls need — search box,
 * filters (single and multi-choice), filter chips, sort menu and column
 * headers, paging, the "11–20 of 41" range, and a status for empty states —
 * built from one `useCursorListParams` or `usePagedListParams` result. Headless:
 * it returns state and handlers, and the UI draws them.
 *
 * @param list - The result of `useCursorListParams` or `usePagedListParams`
 * @param options - What the API reported (`rowCount`, cursors) and which controls the table offers
 * @returns `{ search, filters, activeFilters, sort, pagination, range, status, isFiltered, isDirty, isPending, clearFilters, reset }`
 *
 * @example
 * const list = usePagedListParams({ filterKeys: ["status"] });
 * const controls = useListControls(list, {
 *   rowCount: data.total,
 *   search: { label: "Search users" },
 *   filters: [{ key: "status", label: "Status", multiple: true, options: STATUS_OPTIONS }],
 *   sortOptions: [{ value: "name", label: "Name" }],
 * });
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getFilterValues,
  getListPageRange,
  type ListPageRange,
  type ListSortOrder,
} from "./list-params.js";
import type { UseCursorListParamsResult } from "./use-cursor-list-params.js";
import type { UsePagedListParamsResult } from "./use-paged-list-params.js";

export type ListControlsOption = {
  value: string;
  label: string;
  /** How many rows have this value, where the API reports it. */
  count?: number;
};

export type ListControlsFilterOptions<TFilterKey extends string = string> = {
  /** The URL key and API param; must be in the list's `filterKeys`. */
  key: TFilterKey;
  label: string;
  options: readonly ListControlsOption[];
  /** Several values at once (`?status=active,paused`). Default: one value. */
  multiple?: boolean;
  /** Single-choice only: the label of the "everything" choice, such as "All statuses". Default: "All". */
  allLabel?: string;
};

export type ListControlsSearchOptions = {
  /** The search box's accessible name: "Search users". */
  label: string;
  placeholder?: string;
  /** The longest search the API takes; typing stops there. */
  maxLength?: number;
  /** `live` (default) searches as you type, after a pause; `submit` waits for Enter. */
  mode?: "live" | "submit";
  /** Live mode's pause before searching. Default: 300 ms. */
  debounceMs?: number;
};

/** Cursor lists only: the cursors from the API's latest response. */
export type ListControlsCursors = { next: string | null; previous: string | null };

export type UseListControlsOptions<TFilterKey extends string = string> = {
  /** Every row the API matched, across all pages; null when the API doesn't count. */
  rowCount: number | null;
  /** Whether a further page exists, for a paged API that reports no total. */
  hasNext?: boolean;
  /** The page size the API actually used, when it ignores the one asked for. */
  apiPageSize?: number;
  search?: ListControlsSearchOptions;
  filters?: readonly ListControlsFilterOptions<TFilterKey>[];
  /** The fields the API can sort by. Leave out for a list that can't be sorted. */
  sortOptions?: readonly ListControlsOption[];
  /** Page sizes to offer, such as `[10, 25, 50]`. */
  pageSizeOptions?: readonly number[];
  cursors?: ListControlsCursors;
};

export type ListControlsSearch = {
  /** What's typed, which can run ahead of the URL while a live search waits. */
  value: string;
  onChange: (value: string) => void;
  /** Runs the search now — on Enter, or in submit mode. */
  onSubmit: () => void;
  clear: () => void;
  label: string;
  placeholder?: string;
  maxLength?: number;
};

export type ListControlsSingleFilter<TFilterKey extends string = string> = {
  key: TFilterKey;
  label: string;
  multiple: false;
  /** The "everything" choice first, then the configured options. */
  options: ListControlsOption[];
  value: string;
  onChange: (value: string) => void;
};

export type ListControlsMultiFilter<TFilterKey extends string = string> = {
  key: TFilterKey;
  label: string;
  multiple: true;
  options: ListControlsOption[];
  /** Empty means "all". */
  values: string[];
  onChange: (values: string[]) => void;
  toggle: (value: string) => void;
};

export type ListControlsFilter<TFilterKey extends string = string> =
  | ListControlsSingleFilter<TFilterKey>
  | ListControlsMultiFilter<TFilterKey>;

/** One applied filter value, for a removable chip. */
export type ListControlsActiveFilter<TFilterKey extends string = string> = {
  key: TFilterKey;
  label: string;
  value: string;
  valueLabel: string;
  remove: () => void;
};

export type ListControlsColumnSort = {
  /** This column's sort order, or null when the list is sorted by another. */
  sortOrder: ListSortOrder | null;
  /** For the column header's `aria-sort`: undefined on the columns the list isn't sorted by. */
  ariaSort: "ascending" | "descending" | undefined;
  /** Sorts by this column ascending, or flips it when it's already the sort. */
  toggle: () => void;
};

export type ListControlsSort = {
  options: readonly ListControlsOption[];
  sortBy: string;
  sortOrder: ListSortOrder;
  onChange: (sortBy: string, sortOrder: ListSortOrder) => void;
  getColumnSort: (columnId: string) => ListControlsColumnSort;
};

export type ListControlsPageSize = {
  pageSize: number;
  pageSizeOptions: readonly number[];
  onPageSizeChange: (pageSize: number) => void;
};

export type ListControlsPagedPagination = ListControlsPageSize & {
  kind: "paged";
  page: number;
  /** Without a total, the pages reached so far, plus one when `hasNext` says there's more. */
  pageCount: number;
  isTotalKnown: boolean;
  onPageChange: (page: number) => void;
};

export type ListControlsCursorPagination = ListControlsPageSize & {
  kind: "cursor";
  /** The page reached, for display; cursor lists can't jump to a page by number. */
  page: number;
  /** Without a total, the pages reached so far, plus one when there's a next cursor. */
  pageCount: number;
  isTotalKnown: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  goToFirst: () => void;
  goToPrevious: () => void;
  goToNext: () => void;
  goToLast: () => void;
};

export type ListControlsPagination =
  | ListControlsPagedPagination
  | ListControlsCursorPagination;

/** The rows on screen, for a "11–20 of 41" line; null too when the total is unknown. */
export type ListControlsRange = ListPageRange & { rowCount: number };

/**
 * `loading` while the list re-renders with new params; `no-matches` when the
 * search or filters leave nothing; `empty` when there's nothing at all yet.
 */
export type ListControlsStatus = "loading" | "results" | "no-matches" | "empty";

export type UseListControlsResult<TFilterKey extends string = string> = {
  /** Undefined unless `search` options are given. */
  search: ListControlsSearch | undefined;
  filters: ListControlsFilter<TFilterKey>[];
  activeFilters: ListControlsActiveFilter<TFilterKey>[];
  /** Undefined unless `sortOptions` are given. */
  sort: ListControlsSort | undefined;
  pagination: ListControlsPagination;
  /** Null when the list is empty. */
  range: ListControlsRange | null;
  status: ListControlsStatus;
  /** True when a search or a filter other than its default narrows the list. */
  isFiltered: boolean;
  isDirty: boolean;
  isPending: boolean;
  clearFilters: () => void;
  reset: () => void;
};

const DEFAULT_DEBOUNCE_MS = 300;
const DEFAULT_ALL_LABEL = "All";
const NO_CURSORS: ListControlsCursors = { next: null, previous: null };

export function useListControls<TFilterKey extends string = string>(
  list: UseCursorListParamsResult<TFilterKey> | UsePagedListParamsResult<TFilterKey>,
  options: UseListControlsOptions<TFilterKey>,
): UseListControlsResult<TFilterKey> {
  const { params, actions, filterSettings, isDirty, isPending } = list;
  const {
    rowCount,
    hasNext: reportedHasNext,
    apiPageSize,
    search: searchOptions,
    filters: filterOptions,
    sortOptions,
    pageSizeOptions,
    cursors,
  } = options;
  const hasSearch = searchOptions !== undefined;
  const searchMode = searchOptions?.mode ?? "live";
  const debounceMs = searchOptions?.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const searchLabel = searchOptions?.label ?? "";
  const searchPlaceholder = searchOptions?.placeholder;
  const searchMaxLength = searchOptions?.maxLength;

  // The search box's draft. It resets when the URL's search changes from
  // elsewhere (Back, a reset), but not when the URL is only catching up with
  // a search this hook sent — that would drop letters typed in the meantime.
  const [draft, setDraft] = useState(params.search);
  const [sentSearch, setSentSearch] = useState(params.search);
  const [seenSearch, setSeenSearch] = useState(params.search);
  if (params.search !== seenSearch) {
    setSeenSearch(params.search);
    if (params.search !== sentSearch) setDraft(params.search);
  }

  const { setSearch, submitSearch } = actions;
  useEffect(() => {
    if (!hasSearch || searchMode !== "live" || draft === params.search) return;
    const timer = setTimeout(() => {
      setSentSearch(draft);
      setSearch(draft);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [hasSearch, searchMode, draft, params.search, debounceMs, setSearch]);

  // Compared by content: callers pass these inline, a new identity every render.
  const filterOptionsKey = JSON.stringify(filterOptions ?? null);
  const sortOptionsKey = JSON.stringify(sortOptions ?? null);
  const pageSizeOptionsKey = (pageSizeOptions ?? []).join(",");
  const nextCursor = (cursors ?? NO_CURSORS).next;
  const previousCursor = (cursors ?? NO_CURSORS).previous;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the *Key strings stand in for their arrays.
  return useMemo(() => {
    const { noFilterValue, filterDefaults } = filterSettings;
    const effectivePageSize = apiPageSize ?? params.limit;
    // A cursor list carries the total its first page reported in the URL.
    const totalRows = rowCount ?? ("total" in params ? params.total : undefined) ?? null;
    const isTotalKnown = totalRows !== null;
    const getPageCount = (hasNext: boolean) =>
      isTotalKnown
        ? Math.max(1, Math.ceil(totalRows / effectivePageSize))
        : Math.max(1, params.page) + (hasNext ? 1 : 0);
    const sendSearch = (value: string) => {
      setSentSearch(value);
      submitSearch(value);
    };

    const search: ListControlsSearch | undefined = hasSearch
      ? {
          value: draft,
          onChange: (value) =>
            setDraft(searchMaxLength ? value.slice(0, searchMaxLength) : value),
          onSubmit: () => sendSearch(draft),
          clear: () => {
            setDraft("");
            sendSearch("");
          },
          label: searchLabel,
          placeholder: searchPlaceholder,
          maxLength: searchMaxLength,
        }
      : undefined;

    const filterValues: Readonly<Partial<Record<TFilterKey, string>>> = params.filters;
    const filters: ListControlsFilter<TFilterKey>[] = [];
    const activeFilters: ListControlsActiveFilter<TFilterKey>[] = [];
    for (const filter of filterOptions ?? []) {
      const getValueLabel = (value: string) =>
        filter.options.find((option) => option.value === value)?.label ?? value;
      if (filter.multiple) {
        const values = getFilterValues(filterValues, filter.key);
        const changeValues = (nextValues: string[]) =>
          actions.setFilterValues(filter.key, nextValues);
        const getValuesWithout = (removed: string) =>
          values.filter((value) => value !== removed);
        filters.push({
          key: filter.key,
          label: filter.label,
          multiple: true,
          options: [...filter.options],
          values,
          onChange: changeValues,
          toggle: (value) =>
            changeValues(
              values.includes(value) ? getValuesWithout(value) : [...values, value],
            ),
        });
        for (const value of values) {
          activeFilters.push({
            key: filter.key,
            label: filter.label,
            value,
            valueLabel: getValueLabel(value),
            remove: () => changeValues(getValuesWithout(value)),
          });
        }
      } else {
        const filterDefault = filterDefaults[filter.key] ?? noFilterValue;
        // Parsing fills a filter's default in, so an absent value means "all".
        const value = filterValues[filter.key] ?? noFilterValue;
        filters.push({
          key: filter.key,
          label: filter.label,
          multiple: false,
          options: [
            { value: noFilterValue, label: filter.allLabel ?? DEFAULT_ALL_LABEL },
            ...filter.options,
          ],
          value,
          onChange: (nextValue) => actions.setFilter(filter.key, nextValue),
        });
        // A chip only for a real narrowing — not "all", and not the filter's own default.
        if (value !== noFilterValue && value !== filterDefault) {
          activeFilters.push({
            key: filter.key,
            label: filter.label,
            value,
            valueLabel: getValueLabel(value),
            remove: () => actions.setFilter(filter.key, filterDefault),
          });
        }
      }
    }

    const sort: ListControlsSort | undefined = sortOptions && {
      options: sortOptions,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      onChange: (sortBy, sortOrder) => actions.setSort(sortBy, sortOrder),
      getColumnSort: (columnId) => {
        const sortOrder = params.sortBy === columnId ? params.sortOrder : null;
        return {
          sortOrder,
          ariaSort:
            sortOrder === "asc"
              ? "ascending"
              : sortOrder === "desc"
                ? "descending"
                : undefined,
          toggle: () => actions.setSort(columnId, sortOrder === "asc" ? "desc" : "asc"),
        };
      },
    };

    const pageSizeControls: ListControlsPageSize = {
      pageSize: params.limit,
      pageSizeOptions: pageSizeOptions ?? [],
      onPageSizeChange: (pageSize) => actions.setLimit(pageSize),
    };

    let pagination: ListControlsPagination;
    let rangeParams: { page: number; limit: number; direction?: string };
    const total = totalRows ?? undefined;
    let pageCount: number;
    if ("setPage" in actions) {
      pageCount = getPageCount(reportedHasNext ?? false);
      const page = Math.min(params.page, pageCount);
      rangeParams = { page, limit: effectivePageSize };
      pagination = {
        ...pageSizeControls,
        kind: "paged",
        page,
        pageCount,
        isTotalKnown,
        // A NaN page (an empty number field) goes to the first page.
        onPageChange: (nextPage) =>
          actions.setPage(Math.min(Math.max(1, Math.trunc(nextPage) || 1), pageCount)),
      };
    } else {
      const hasNext = nextCursor !== null;
      pageCount = getPageCount(hasNext);
      const direction = "direction" in params ? params.direction : "";
      rangeParams = { page: params.page, limit: effectivePageSize, direction };
      const isLast = direction === "last";
      const page = isLast && isTotalKnown ? pageCount : Math.min(params.page, pageCount);
      // Without a total, a "last" jump doesn't know its page number, but isn't the first.
      const hasPrevious =
        (page > 1 || (isLast && !isTotalKnown)) && previousCursor !== null;
      pagination = {
        ...pageSizeControls,
        kind: "cursor",
        page,
        pageCount,
        isTotalKnown,
        hasPrevious,
        hasNext,
        goToFirst: () => actions.goToFirst(),
        goToPrevious: () => {
          if (hasPrevious) actions.goToPrevious(previousCursor, total);
        },
        goToNext: () => {
          if (hasNext) actions.goToNext(nextCursor, total);
        },
        goToLast: () => actions.goToLast(total),
      };
    }

    const pageRange = isTotalKnown
      ? getListPageRange(rangeParams, { total: totalRows, pageCount })
      : null;
    const range: ListControlsRange | null =
      pageRange && isTotalKnown ? { ...pageRange, rowCount: totalRows } : null;

    const isFiltered = params.search !== "" || activeFilters.length > 0;
    const status: ListControlsStatus = isPending
      ? "loading"
      : totalRows === null || totalRows > 0
        ? "results"
        : isFiltered
          ? "no-matches"
          : "empty";

    return {
      search,
      filters,
      activeFilters,
      sort,
      pagination,
      range,
      status,
      isFiltered,
      isDirty,
      isPending,
      clearFilters: () => {
        setDraft("");
        setSentSearch("");
        actions.clearFilters();
      },
      reset: () => {
        setDraft("");
        setSentSearch("");
        actions.reset();
      },
    };
  }, [
    params,
    actions,
    filterSettings,
    isDirty,
    isPending,
    rowCount,
    reportedHasNext,
    apiPageSize,
    filterOptionsKey,
    sortOptionsKey,
    pageSizeOptionsKey,
    nextCursor,
    previousCursor,
    hasSearch,
    searchLabel,
    searchPlaceholder,
    searchMaxLength,
    draft,
    submitSearch,
  ]);
}
