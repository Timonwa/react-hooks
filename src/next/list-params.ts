/**
 * @description What the cursor and paged list-param models share: options,
 * filter and limit parsing, query serialization, and the page range. Pure —
 * no "use client" — so Server Components and client hooks run the same code.
 */

import { getFirstSearchParam, type SearchParamsRecord } from "./search-params.js";

export type ListSortOrder = "asc" | "desc";

/**
 * What a filter menu calls its "no narrowing" option. Chosen, it leaves the URL
 * rather than being written to it — `?status=all` would read as filtered.
 */
export const NO_FILTER_VALUE = "all";

/**
 * Joins the values of a multi-choice filter in one URL param
 * (`?status=active,paused`), the shape most list APIs accept as-is.
 * Option values must not contain it.
 */
export const FILTER_VALUE_SEPARATOR = ",";

/**
 * The filters a parsed list has set, by key. With the default `string` key it
 * stays a plain record; with a key union, a key that isn't set is absent.
 */
export type ListFilters<TFilterKey extends string = string> = string extends TFilterKey
  ? Record<string, string>
  : Partial<Record<TFilterKey, string>>;

export type ListParamOptions<TFilterKey extends string = string> = {
  defaultLimit?: number;
  /** A hand-edited `?limit=` above this is capped to it. */
  maxLimit?: number;
  defaultSortBy?: string;
  defaultSortOrder?: ListSortOrder;
  /**
   * The filter keys this list owns — an allowlist. A param not named here is
   * never read as a filter and survives a reset, so a drawer's, tab's or OAuth
   * callback's param can't make the list look filtered or be cleared by it.
   */
  filterKeys?: readonly TFilterKey[];
  /**
   * A filter's value while the URL has none (a list that opens on `live`).
   * Parsing fills it in, so the API gets what the UI shows; choosing "all"
   * writes the no-filter value to the URL instead.
   */
  filterDefaults?: Readonly<Partial<Record<TFilterKey, string>>>;
  /** The no-filter value; override only where a real filter value is the word "all". */
  noFilterValue?: string;
};

/** The defaults a list model starts from, every one filled in. */
export type ListParamDefaults = Required<
  Pick<
    ListParamOptions,
    "defaultLimit" | "maxLimit" | "defaultSortBy" | "defaultSortOrder"
  >
>;

/** A Server Component page's `searchParams` prop (a promise in Next 15+). */
export type SearchParamsInput = SearchParamsRecord | Promise<SearchParamsRecord>;

export function resolveListParamDefaults(
  options: ListParamOptions<string>,
  defaults: ListParamDefaults,
): ListParamDefaults {
  return {
    defaultLimit: options.defaultLimit ?? defaults.defaultLimit,
    maxLimit: options.maxLimit ?? defaults.maxLimit,
    defaultSortBy: options.defaultSortBy ?? defaults.defaultSortBy,
    defaultSortOrder: options.defaultSortOrder ?? defaults.defaultSortOrder,
  };
}

export function readFilters(
  searchParams: URLSearchParams,
  options: ListParamOptions<string>,
  reservedKeys: readonly string[],
): Record<string, string> {
  const { filterKeys = [], filterDefaults, noFilterValue = NO_FILTER_VALUE } = options;
  const filters: Record<string, string> = {};
  for (const key of filterKeys) {
    if (reservedKeys.includes(key)) continue;
    const value = searchParams.get(key) || filterDefaults?.[key];
    if (value && value !== noFilterValue) filters[key] = value;
  }
  return filters;
}

export function areFiltersEqual(
  first: Readonly<Partial<Record<string, string>>>,
  second: Readonly<Partial<Record<string, string>>>,
): boolean {
  const firstKeys = Object.keys(first);
  return (
    firstKeys.length === Object.keys(second).length &&
    firstKeys.every((key) => first[key] === second[key])
  );
}

// A hand-edited URL is no reason to send the API a limit it will reject.
export function readLimit(raw: string | null, defaults: ListParamDefaults): number {
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit <= 0) return defaults.defaultLimit;
  return Math.min(limit, defaults.maxLimit);
}

export function readSortOrder(
  raw: string | null,
  fallback: ListSortOrder,
): ListSortOrder {
  return raw === "asc" || raw === "desc" ? raw : fallback;
}

// A repeated key keeps its first value, as URLSearchParams.get does on the client.
export async function toUrlSearchParams(
  input: SearchParamsInput,
): Promise<URLSearchParams> {
  const resolved = await input;
  const searchParams = new URLSearchParams();
  for (const [key, raw] of Object.entries(resolved)) {
    const value = getFirstSearchParam(raw);
    if (value !== undefined) searchParams.set(key, value);
  }
  return searchParams;
}

export function serializeQuery(
  entries: Readonly<Record<string, string | number | undefined>>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

export type ListPageRange = { page: number; from: number; to: number };

export type ListPageRangeCounts = { total: number; pageCount: number };

/**
 * Where a page sits in the whole list, for a "11–20 of 41" line. Works for
 * both models; `direction: "last"` (cursor) resolves to the final page.
 * @returns The range, or null when the list is empty
 * @example getListPageRange({ page: 2, limit: 10 }, { total: 41, pageCount: 5 }) // { page: 2, from: 11, to: 20 }
 */
export function getListPageRange(
  params: {
    page: number;
    limit: number;
    direction?: string;
  },
  counts: ListPageRangeCounts,
): ListPageRange | null {
  if (counts.total <= 0) return null;
  const lastPage = Math.max(1, counts.pageCount);
  // A "last" jump only learns its page number once the API reports the count.
  const page = params.direction === "last" ? lastPage : Math.min(params.page, lastPage);
  const from = (page - 1) * params.limit + 1;
  return { page, from, to: Math.min(page * params.limit, counts.total) };
}

/**
 * The values chosen in a multi-choice filter, read from parsed list params.
 * Empty when the filter isn't set, which means "all".
 * @example getFilterValues({ status: "active,paused" }, "status") // ["active", "paused"]
 */
export function getFilterValues<TFilterKey extends string = string>(
  filters: Readonly<Partial<Record<TFilterKey, string>>>,
  key: TFilterKey,
): string[] {
  const raw = filters[key];
  if (!raw) return [];
  return raw
    .split(FILTER_VALUE_SEPARATOR)
    .map((value) => value.trim())
    .filter(Boolean);
}

/**
 * Marks the columns a list can be sorted by, from the sort fields its API
 * accepts — so a column header never offers a sort the API would refuse.
 * Structural on purpose: any column type with an `id` works.
 * @example markSortableColumns([{ id: "name" }, { id: "notes" }], ["name"]) // [{ id: "name", isSortable: true }, { id: "notes", isSortable: false }]
 */
export function markSortableColumns<TColumn extends { id: string }>(
  columns: readonly TColumn[],
  sortFields: readonly string[],
): (TColumn & { isSortable: boolean })[] {
  return columns.map((column) => ({
    ...column,
    isSortable: sortFields.includes(column.id),
  }));
}
