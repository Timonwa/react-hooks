/**
 * @description What the cursor and paged list-param models share: config,
 * filter and limit parsing, query serialisation, and the page range. Pure —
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

export type ListParamConfig = {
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
  filterKeys?: readonly string[];
};

export type ResolvedListParamConfig = Required<Omit<ListParamConfig, "filterKeys">>;

/** A Server Component page's `searchParams` prop (a promise in Next 15+). */
export type SearchParamsInput = SearchParamsRecord | Promise<SearchParamsRecord>;

export function resolveListParamConfig(
  config: ListParamConfig,
  defaults: ResolvedListParamConfig,
): ResolvedListParamConfig {
  const resolved = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof ResolvedListParamConfig)[]) {
    const value = config[key];
    if (value !== undefined) Object.assign(resolved, { [key]: value });
  }
  return resolved;
}

export function readFilters(
  searchParams: URLSearchParams,
  filterKeys: readonly string[] | undefined,
  reservedKeys: readonly string[],
): Record<string, string> {
  const filters: Record<string, string> = {};
  for (const key of filterKeys ?? []) {
    if (reservedKeys.includes(key)) continue;
    const value = searchParams.get(key);
    if (value) filters[key] = value;
  }
  return filters;
}

// A hand-edited URL is no reason to send the API a limit it will reject.
export function readLimit(raw: string | null, config: ResolvedListParamConfig): number {
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit <= 0) return config.defaultLimit;
  return Math.min(limit, config.maxLimit);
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
  entries: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

export type ListPageRange = { page: number; from: number; to: number };

/**
 * Where a page sits in the whole list, for a "11–20 of 41" line. Works for
 * both models; `dir: "last"` (cursor) resolves to the final page.
 * @returns The range, or null when the list is empty
 * @example getListPageRange({ page: 2, limit: 10 }, { total: 41, totalPages: 5 }) // { page: 2, from: 11, to: 20 }
 */
export function getListPageRange(
  params: { page: number; limit: number; dir?: string },
  result: { total: number; totalPages: number },
): ListPageRange | null {
  if (result.total <= 0) return null;
  const lastPage = Math.max(1, result.totalPages);
  // A "last" jump only learns its page number once the API reports the count.
  const page = params.dir === "last" ? lastPage : Math.min(params.page, lastPage);
  const from = (page - 1) * params.limit + 1;
  return { page, from, to: Math.min(page * params.limit, result.total) };
}

/**
 * The values chosen in a multi-choice filter, read from parsed list params.
 * Empty when the filter isn't set, which means "all".
 * @example getFilterValues({ status: "active,paused" }, "status") // ["active", "paused"]
 */
export function getFilterValues(
  filters: Readonly<Record<string, string>>,
  key: string,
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
 * @example withSortableColumns([{ id: "name" }, { id: "notes" }], ["name"]) // [{ id: "name", sortable: true }, { id: "notes", sortable: false }]
 */
export function withSortableColumns<T extends { id: string }>(
  columns: readonly T[],
  sortFields: readonly string[],
): (T & { sortable: boolean })[] {
  return columns.map((column) => ({
    ...column,
    sortable: sortFields.includes(column.id),
  }));
}
