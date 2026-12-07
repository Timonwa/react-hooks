/**
 * @description Everything a list or table's controls need — search box,
 * filters (single and multi-choice), filter chips, sort menu and column
 * headers, paging, the "11–20 of 41" range, and a status for empty states —
 * built from one `useCursorListParams` or `usePagedListParams` result. Headless:
 * it returns state and handlers, and the UI draws them.
 *
 * @param list - The result of `useCursorListParams` or `usePagedListParams`
 * @param config - What the API reported (`totalRows`, cursors) and which controls the table offers
 * @returns `{ search, filters, activeFilters, sort, pagination, range, status, isFiltered, isDirty, busy, clearFilters, reset }`
 *
 * @example
 * const list = usePagedListParams({ filterKeys: ["status"] });
 * const controls = useListControls(list, {
 *   totalRows: data.total,
 *   search: { label: "Search users" },
 *   filters: [{ key: "status", label: "Status", multiple: true, options: STATUS_OPTIONS }],
 *   sortOptions: [{ value: "name", label: "Name" }],
 * });
 */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getFilterValues, getListPageRange, type ListPageRange } from "./list-params.js";
import type { useCursorListParams } from "./use-cursor-list-params.js";
import type { usePagedListParams } from "./use-paged-list-params.js";

type CursorList = ReturnType<typeof useCursorListParams>;
type PagedList = ReturnType<typeof usePagedListParams>;

export type ListControlsOption = {
  value: string;
  label: string;
  /** How many rows have this value, where the API reports it. */
  count?: number;
};

export type ListControlsFilterConfig = {
  /** The URL key and API param; must be in the list's `filterKeys`. */
  key: string;
  label: string;
  options: readonly ListControlsOption[];
  /** Several values at once (`?status=active,paused`). Default: one value. */
  multiple?: boolean;
  /** Single-choice only: the label of the "everything" choice, such as "All statuses". Default: "All". */
  allLabel?: string;
};

export type UseListControlsConfig = {
  /** Every row the API matched, across all pages. */
  totalRows: number;
  /** The page size the API actually used, when it ignores the one asked for. */
  pageSize?: number;
  search?: {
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
  filters?: readonly ListControlsFilterConfig[];
  /** The fields the API can sort by. Leave out for a list that can't be sorted. */
  sortOptions?: readonly ListControlsOption[];
  /** Page sizes to offer, such as `[10, 25, 50]`. */
  rowsPerPageOptions?: readonly number[];
  /** Cursor lists only: the cursors from the API's latest response. */
  cursors?: { next: string | null; previous: string | null };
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

export type ListControlsSingleFilter = {
  key: string;
  label: string;
  multiple: false;
  /** The "everything" choice first, then the configured options. */
  options: ListControlsOption[];
  value: string;
  onChange: (value: string) => void;
};

export type ListControlsMultiFilter = {
  key: string;
  label: string;
  multiple: true;
  options: ListControlsOption[];
  /** Empty means "all". */
  values: string[];
  onChange: (values: string[]) => void;
  toggle: (value: string) => void;
};

export type ListControlsFilter = ListControlsSingleFilter | ListControlsMultiFilter;

/** One applied filter value, for a removable chip. */
export type ListControlsActiveFilter = {
  key: string;
  label: string;
  value: string;
  valueLabel: string;
  remove: () => void;
};

export type ListControlsColumnSort = {
  direction: "asc" | "desc" | null;
  /** For the column header's `aria-sort`. */
  ariaSort: "ascending" | "descending" | "none";
  /** Sorts by this column ascending, or flips it when it's already the sort. */
  toggle: () => void;
};

export type ListControlsSort = {
  options: readonly ListControlsOption[];
  sortBy: string;
  sortOrder: "asc" | "desc";
  onChange: (sortBy: string, sortOrder: "asc" | "desc") => void;
  getColumnSort: (columnId: string) => ListControlsColumnSort;
};

type PageSizeControls = {
  rowsPerPage: number;
  rowsPerPageOptions: readonly number[];
  onRowsPerPageChange: (rowsPerPage: number) => void;
};

export type ListControlsPagination =
  | (PageSizeControls & {
      kind: "pages";
      page: number;
      pageCount: number;
      onPageChange: (page: number) => void;
    })
  | (PageSizeControls & {
      kind: "cursor";
      /** The page reached, for display; cursor lists can't jump to a page by number. */
      page: number;
      pageCount: number;
      hasPrevious: boolean;
      hasNext: boolean;
      goToFirst: () => void;
      goToPrevious: () => void;
      goToNext: () => void;
      goToLast: () => void;
    });

/**
 * `loading` while the list re-renders with new params; `no-matches` when the
 * search or filters leave nothing; `empty` when there's nothing at all yet.
 */
export type ListControlsStatus = "loading" | "results" | "no-matches" | "empty";

const DEFAULT_DEBOUNCE_MS = 300;
const DEFAULT_ALL_LABEL = "All";

function isPagedList(list: CursorList | PagedList): list is PagedList {
  return "setPage" in list.actions;
}

export function useListControls(
  list: CursorList | PagedList,
  config: UseListControlsConfig,
) {
  const { params, actions, filterSettings, isDirty, isPending } = list;
  const { totalRows, search: searchConfig } = config;
  const searchMode = searchConfig?.mode ?? "live";
  const debounceMs = searchConfig?.debounceMs ?? DEFAULT_DEBOUNCE_MS;

  // The search box's draft. It resets when the URL's search changes from
  // elsewhere (Back, a reset), but not when the URL is only catching up with
  // a search this hook sent — that would drop letters typed in the meantime.
  const [draft, setDraft] = useState(params.search);
  const [seenSearch, setSeenSearch] = useState(params.search);
  const lastSentRef = useRef(params.search);
  if (params.search !== seenSearch) {
    setSeenSearch(params.search);
    if (params.search !== lastSentRef.current) setDraft(params.search);
  }

  const { setSearch, submitSearch } = actions;
  useEffect(() => {
    if (!searchConfig || searchMode !== "live" || draft === params.search) return;
    const timer = setTimeout(() => {
      lastSentRef.current = draft;
      setSearch(draft);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [searchConfig, searchMode, draft, params.search, debounceMs, setSearch]);

  return useMemo(() => {
    const { noFilterValue, filterDefaults } = filterSettings;
    const pageSize = config.pageSize ?? params.limit;
    const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));

    const search: ListControlsSearch | undefined = searchConfig && {
      value: draft,
      onChange: (value) =>
        setDraft(searchConfig.maxLength ? value.slice(0, searchConfig.maxLength) : value),
      onSubmit: () => {
        lastSentRef.current = draft;
        submitSearch(draft);
      },
      clear: () => {
        setDraft("");
        lastSentRef.current = "";
        submitSearch("");
      },
      label: searchConfig.label,
      placeholder: searchConfig.placeholder,
      maxLength: searchConfig.maxLength,
    };

    const filters: ListControlsFilter[] = [];
    const activeFilters: ListControlsActiveFilter[] = [];
    for (const filter of config.filters ?? []) {
      const labelOf = (value: string) =>
        filter.options.find((option) => option.value === value)?.label ?? value;
      if (filter.multiple) {
        const values = getFilterValues(params.filters, filter.key);
        const onChange = (next: string[]) => actions.setFilterValues(filter.key, next);
        filters.push({
          key: filter.key,
          label: filter.label,
          multiple: true,
          options: [...filter.options],
          values,
          onChange,
          toggle: (value) =>
            onChange(
              values.includes(value)
                ? values.filter((v) => v !== value)
                : [...values, value],
            ),
        });
        for (const value of values) {
          activeFilters.push({
            key: filter.key,
            label: filter.label,
            value,
            valueLabel: labelOf(value),
            remove: () => onChange(values.filter((v) => v !== value)),
          });
        }
      } else {
        const fallback = filterDefaults[filter.key] ?? noFilterValue;
        const value = params.filters[filter.key] ?? fallback;
        filters.push({
          key: filter.key,
          label: filter.label,
          multiple: false,
          options: [
            { value: noFilterValue, label: filter.allLabel ?? DEFAULT_ALL_LABEL },
            ...filter.options,
          ],
          value,
          onChange: (next) => actions.setFilter(filter.key, next),
        });
        // A chip only for a real narrowing — not "all", and not the filter's own default.
        if (value !== noFilterValue && value !== fallback) {
          activeFilters.push({
            key: filter.key,
            label: filter.label,
            value,
            valueLabel: labelOf(value),
            remove: () => actions.setFilter(filter.key, fallback),
          });
        }
      }
    }

    const sort: ListControlsSort | undefined = config.sortOptions && {
      options: config.sortOptions,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      onChange: (sortBy, sortOrder) => actions.setSort(sortBy, sortOrder),
      getColumnSort: (columnId) => {
        const direction = params.sortBy === columnId ? params.sortOrder : null;
        return {
          direction,
          ariaSort:
            direction === "asc"
              ? "ascending"
              : direction === "desc"
                ? "descending"
                : "none",
          toggle: () => actions.setSort(columnId, direction === "asc" ? "desc" : "asc"),
        };
      },
    };

    const pageSizeControls: PageSizeControls = {
      rowsPerPage: params.limit,
      rowsPerPageOptions: config.rowsPerPageOptions ?? [],
      onRowsPerPageChange: (rowsPerPage) => actions.setLimit(rowsPerPage),
    };

    let pagination: ListControlsPagination;
    let rangeParams: { page: number; limit: number; dir?: string };
    if (isPagedList(list)) {
      const page = Math.min(list.params.page, pageCount);
      rangeParams = { page, limit: pageSize };
      pagination = {
        ...pageSizeControls,
        kind: "pages",
        page,
        pageCount,
        onPageChange: (next) =>
          list.actions.setPage(Math.min(Math.max(1, Math.trunc(next)), pageCount)),
      };
    } else {
      const cursorActions = list.actions;
      const cursors = config.cursors ?? { next: null, previous: null };
      rangeParams = { page: list.params.page, limit: pageSize, dir: list.params.dir };
      const page =
        list.params.dir === "last" ? pageCount : Math.min(list.params.page, pageCount);
      pagination = {
        ...pageSizeControls,
        kind: "cursor",
        page,
        pageCount,
        hasPrevious: page > 1 && cursors.previous !== null,
        hasNext: cursors.next !== null,
        goToFirst: () => cursorActions.goToFirst(),
        goToPrevious: () => cursorActions.goToPrevious(cursors.previous, totalRows),
        goToNext: () => cursorActions.goToNext(cursors.next, totalRows),
        goToLast: () => cursorActions.goToLast(totalRows),
      };
    }

    const pageRange = getListPageRange(rangeParams, {
      total: totalRows,
      totalPages: pageCount,
    });
    const range: (ListPageRange & { total: number }) | null = pageRange && {
      ...pageRange,
      total: totalRows,
    };

    const isFiltered = params.search !== "" || activeFilters.length > 0;
    const status: ListControlsStatus = isPending
      ? "loading"
      : totalRows > 0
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
      busy: isPending,
      clearFilters: () => {
        setDraft("");
        lastSentRef.current = "";
        actions.clearFilters();
      },
      reset: () => {
        setDraft("");
        lastSentRef.current = "";
        actions.reset();
      },
    };
  }, [
    list,
    params,
    actions,
    filterSettings,
    isDirty,
    isPending,
    config.filters,
    config.sortOptions,
    config.pageSize,
    config.rowsPerPageOptions,
    config.cursors,
    totalRows,
    searchConfig,
    draft,
    submitSearch,
  ]);
}
