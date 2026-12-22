import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLastHref, router, setUrl } from "./_test-navigation.js";
import {
  type ListControlsMultiFilter,
  type ListControlsPagination,
  type ListControlsSingleFilter,
  type UseCursorListParamsOptions,
  type UseListControlsOptions,
  type UsePagedListParamsOptions,
  useCursorListParams,
  useListControls,
  usePagedListParams,
} from "./index.js";

vi.mock(
  "next/navigation",
  async () => (await import("./_test-navigation.js")).navigationMock,
);

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

function renderPaged(
  options: Partial<UseListControlsOptions> = {},
  listOptions: UsePagedListParamsOptions = { filterKeys: ["status", "role"] },
) {
  return renderHook(() =>
    useListControls(usePagedListParams(listOptions), { rowCount: 45, ...options }),
  );
}

function renderCursor(
  options: Partial<UseListControlsOptions> = {},
  listOptions: UseCursorListParamsOptions = {},
) {
  return renderHook(() =>
    useListControls(useCursorListParams(listOptions), { rowCount: 45, ...options }),
  );
}

function getCursorPagination(pagination: ListControlsPagination) {
  if (pagination.kind !== "cursor") throw new Error("expected cursor paging");
  return pagination;
}

function getPagedPagination(pagination: ListControlsPagination) {
  if (pagination.kind !== "paged") throw new Error("expected numbered pages");
  return pagination;
}

describe("useListControls", () => {
  beforeEach(() => {
    setUrl("/users");
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  describe("single-choice filters", () => {
    const filters = [
      {
        key: "status",
        label: "Status",
        options: STATUS_OPTIONS,
        allLabel: "All statuses",
      },
    ];

    it("offers an 'all' choice first and reads the current value", () => {
      setUrl("/users?status=paused");
      const { result } = renderPaged({ filters });
      const filter = result.current.filters[0] as ListControlsSingleFilter;
      expect(filter.multiple).toBe(false);
      expect(filter.options[0]).toEqual({ value: "all", label: "All statuses" });
      expect(filter.value).toBe("paused");
    });

    it("writes a change to the URL", () => {
      const { result } = renderPaged({ filters });
      const filter = result.current.filters[0] as ListControlsSingleFilter;
      act(() => filter.onChange("active"));
      expect(getLastHref("push")).toBe("/users?status=active");
      expect((result.current.filters[0] as ListControlsSingleFilter).value).toBe(
        "active",
      );
    });

    it("shows a removable chip", () => {
      setUrl("/users?status=paused");
      const { result } = renderPaged({ filters });
      expect(result.current.activeFilters).toMatchObject([
        { key: "status", value: "paused", valueLabel: "Paused" },
      ]);
      act(() => result.current.activeFilters[0]?.remove());
      expect(getLastHref("push")).toBe("/users");
    });

    it("treats the filter's own default as unfiltered", () => {
      const { result } = renderPaged(
        { filters },
        { filterKeys: ["status"], filterDefaults: { status: "active" } },
      );
      expect((result.current.filters[0] as ListControlsSingleFilter).value).toBe(
        "active",
      );
      expect(result.current.activeFilters).toEqual([]);
      expect(result.current.isFiltered).toBe(false);
    });

    it("shows all, with no chip, once all is chosen over a default", () => {
      const { result } = renderPaged(
        { filters },
        { filterKeys: ["status"], filterDefaults: { status: "active" } },
      );
      act(() => (result.current.filters[0] as ListControlsSingleFilter).onChange("all"));
      expect(getLastHref("push")).toBe("/users?status=all");
      expect((result.current.filters[0] as ListControlsSingleFilter).value).toBe("all");
      expect(result.current.activeFilters).toEqual([]);
    });

    it("removes a chip back to the filter's default", () => {
      setUrl("/users?status=paused");
      const { result } = renderPaged(
        { filters },
        { filterKeys: ["status"], filterDefaults: { status: "active" } },
      );
      act(() => result.current.activeFilters[0]?.remove());
      expect(getLastHref("push")).toBe("/users");
      expect((result.current.filters[0] as ListControlsSingleFilter).value).toBe(
        "active",
      );
    });
  });

  describe("multi-choice filters", () => {
    const filters = [
      { key: "status", label: "Status", options: STATUS_OPTIONS, multiple: true },
    ];

    it("reads several values and shows a chip per value", () => {
      setUrl("/users?status=active%2Cpaused");
      const { result } = renderPaged({ filters });
      const filter = result.current.filters[0] as ListControlsMultiFilter;
      expect(filter.values).toEqual(["active", "paused"]);
      expect(result.current.activeFilters.map((chip) => chip.valueLabel)).toEqual([
        "Active",
        "Paused",
      ]);
    });

    it("toggles one value off", () => {
      setUrl("/users?status=active%2Cpaused");
      const { result } = renderPaged({ filters });
      act(() => (result.current.filters[0] as ListControlsMultiFilter).toggle("active"));
      expect(getLastHref("push")).toBe("/users?status=paused");
    });

    it("toggles one value on", () => {
      setUrl("/users?status=active");
      const { result } = renderPaged({ filters });
      act(() => (result.current.filters[0] as ListControlsMultiFilter).toggle("paused"));
      expect(getLastHref("push")).toBe("/users?status=active%2Cpaused");
    });

    it("writes every value from onChange", () => {
      const { result } = renderPaged({ filters });
      act(() =>
        (result.current.filters[0] as ListControlsMultiFilter).onChange([
          "paused",
          "active",
        ]),
      );
      expect(getLastHref("push")).toBe("/users?status=paused%2Cactive");
    });

    it("removes just the chip's value", () => {
      setUrl("/users?status=active%2Cpaused");
      const { result } = renderPaged({ filters });
      act(() => result.current.activeFilters[1]?.remove());
      expect(getLastHref("push")).toBe("/users?status=active");
    });
  });

  describe("search", () => {
    it("searches as you type after a pause, replacing the history entry", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search users" } });
      act(() => result.current.search?.onChange("ada"));
      expect(result.current.search?.value).toBe("ada");
      act(() => void vi.advanceTimersByTime(299));
      expect(router.replace).not.toHaveBeenCalled();
      act(() => void vi.advanceTimersByTime(1));
      expect(getLastHref("replace")).toBe("/users?search=ada");
    });

    it("waits the configured debounceMs", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search", debounceMs: 800 } });
      act(() => result.current.search?.onChange("ada"));
      act(() => void vi.advanceTimersByTime(799));
      expect(router.replace).not.toHaveBeenCalled();
      act(() => void vi.advanceTimersByTime(1));
      expect(getLastHref("replace")).toBe("/users?search=ada");
    });

    it("keeps the pause running when the parent re-renders with inline options", () => {
      vi.useFakeTimers();
      // A new options object every render, as a parent component writes it.
      const { result, rerender } = renderHook(() =>
        useListControls(usePagedListParams(), {
          rowCount: 45,
          search: { label: "Search" },
        }),
      );
      act(() => result.current.search?.onChange("ada"));
      act(() => void vi.advanceTimersByTime(200));
      rerender();
      act(() => void vi.advanceTimersByTime(100));
      expect(getLastHref("replace")).toBe("/users?search=ada");
    });

    it("searches at once on Enter in live mode, pushing one entry", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search" } });
      act(() => result.current.search?.onChange("ada"));
      act(() => result.current.search?.onSubmit());
      expect(getLastHref("push")).toBe("/users?search=ada");
      act(() => void vi.advanceTimersByTime(1000));
      expect(router.replace).not.toHaveBeenCalled();
    });

    it("waits for Enter in submit mode, and pushes one entry", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search", mode: "submit" } });
      act(() => result.current.search?.onChange("ada"));
      act(() => void vi.advanceTimersByTime(1000));
      expect(router.replace).not.toHaveBeenCalled();
      act(() => result.current.search?.onSubmit());
      expect(getLastHref("push")).toBe("/users?search=ada");
    });

    it("stops at maxLength", () => {
      const { result } = renderPaged({ search: { label: "Search", maxLength: 3 } });
      act(() => result.current.search?.onChange("adalovelace"));
      expect(result.current.search?.value).toBe("ada");
    });

    it("keeps letters typed while an earlier search is still reaching the URL", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search" } });
      // The navigation is still in flight: the URL hasn't changed yet.
      router.replace.mockImplementationOnce(() => {});
      act(() => result.current.search?.onChange("ab"));
      act(() => void vi.advanceTimersByTime(300));
      act(() => result.current.search?.onChange("abc"));
      act(() => setUrl("/users?search=ab"));
      expect(result.current.search?.value).toBe("abc");
    });

    it("follows a search changed elsewhere, such as Back", () => {
      const { result } = renderPaged({ search: { label: "Search" } });
      act(() => setUrl("/users?search=zoe"));
      expect(result.current.search?.value).toBe("zoe");
    });

    it("clears the box and the URL together", () => {
      setUrl("/users?search=ada");
      const { result } = renderPaged({ search: { label: "Search" } });
      act(() => result.current.search?.clear());
      expect(result.current.search?.value).toBe("");
      expect(getLastHref("push")).toBe("/users");
    });

    it("is absent without search options", () => {
      expect(renderPaged().result.current.search).toBeUndefined();
    });
  });

  describe("sorting", () => {
    const sortOptions = [
      { value: "name", label: "Name" },
      { value: "createdAt", label: "Created" },
    ];

    it("reports aria-sort only on the sorted column", () => {
      setUrl("/users?sortBy=name&sortOrder=asc");
      const { result } = renderPaged({ sortOptions });
      expect(result.current.sort?.getColumnSort("name")).toMatchObject({
        sortOrder: "asc",
        ariaSort: "ascending",
      });
      expect(result.current.sort?.getColumnSort("email")).toMatchObject({
        sortOrder: null,
        ariaSort: undefined,
      });
    });

    it("flips a sorted column", () => {
      setUrl("/users?sortBy=name&sortOrder=asc");
      const { result } = renderPaged({ sortOptions });
      act(() => result.current.sort?.getColumnSort("name").toggle());
      expect(getLastHref("push")).toBe("/users?sortBy=name");
      expect(result.current.sort?.getColumnSort("name").ariaSort).toBe("descending");
    });

    it("sorts an unsorted column ascending", () => {
      const { result } = renderPaged({ sortOptions });
      act(() => result.current.sort?.getColumnSort("email").toggle());
      expect(getLastHref("push")).toBe("/users?sortBy=email&sortOrder=asc");
    });

    it("sorts from the sort menu's onChange", () => {
      const { result } = renderPaged({ sortOptions });
      act(() => result.current.sort?.onChange("createdAt", "asc"));
      expect(getLastHref("push")).toBe("/users?sortBy=createdAt&sortOrder=asc");
      expect(result.current.sort).toMatchObject({
        sortBy: "createdAt",
        sortOrder: "asc",
      });
    });

    it("is absent for a list that can't be sorted", () => {
      expect(renderPaged().result.current.sort).toBeUndefined();
    });
  });

  describe("numbered pages", () => {
    it("counts pages from the row count and clamps a jump", () => {
      setUrl("/users?page=2");
      const { result } = renderPaged({ pageSizeOptions: [10, 25] });
      const pagination = getPagedPagination(result.current.pagination);
      expect(pagination).toMatchObject({
        kind: "paged",
        page: 2,
        pageCount: 5,
        pageSize: 10,
        pageSizeOptions: [10, 25],
      });
      act(() => pagination.onPageChange(99));
      expect(getLastHref("push")).toBe("/users?page=5");
    });

    it("gives the range shown", () => {
      setUrl("/users?page=5");
      expect(renderPaged().result.current.range).toEqual({
        page: 5,
        from: 41,
        to: 45,
        rowCount: 45,
      });
    });

    it("has no range for an empty list", () => {
      expect(renderPaged({ rowCount: 0 }).result.current.range).toBeNull();
    });

    it("counts pages by the API's page size when it differs from the one asked for", () => {
      setUrl("/users?page=2");
      const { result } = renderPaged({ apiPageSize: 20 });
      expect(result.current.pagination).toMatchObject({ pageCount: 3, pageSize: 10 });
      expect(result.current.range).toMatchObject({ from: 21, to: 40 });
    });

    it("counts the pages reached plus one while an API without a total has more", () => {
      setUrl("/users?page=2");
      const { result } = renderPaged({ rowCount: null, hasNext: true });
      const pagination = getPagedPagination(result.current.pagination);
      expect(pagination).toMatchObject({ page: 2, pageCount: 3, isTotalKnown: false });
      expect(result.current.range).toBeNull();
      expect(result.current.status).toBe("results");
      act(() => pagination.onPageChange(9));
      expect(getLastHref("push")).toBe("/users?page=3");
    });

    it("stays on the last page reached when an API without a total has no more", () => {
      setUrl("/users?page=2");
      const { result } = renderPaged({ rowCount: null, hasNext: false });
      const pagination = getPagedPagination(result.current.pagination);
      expect(pagination.pageCount).toBe(2);
      act(() => pagination.onPageChange(3));
      expect(getLastHref("push")).toBe("/users?page=2");
    });

    it("reports a known total", () => {
      expect(renderPaged().result.current.pagination.isTotalKnown).toBe(true);
    });

    it("goes to the first page for a NaN page", () => {
      setUrl("/users?page=3");
      const { result } = renderPaged();
      act(() => getPagedPagination(result.current.pagination).onPageChange(Number.NaN));
      expect(getLastHref("push")).toBe("/users");
    });

    it("changes the page size and returns to page 1", () => {
      setUrl("/users?page=3");
      const { result } = renderPaged({ pageSizeOptions: [10, 25] });
      act(() => result.current.pagination.onPageSizeChange(25));
      expect(getLastHref("push")).toBe("/users?limit=25");
    });
  });

  describe("cursor pages", () => {
    it("moves forward with the API's cursor and carries the row count", () => {
      const { result } = renderCursor({ cursors: { next: "c2", previous: null } });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination).toMatchObject({
        page: 1,
        pageCount: 5,
        hasNext: true,
        hasPrevious: false,
      });
      act(() => pagination.goToNext());
      expect(getLastHref("push")).toBe("/users?cursor=c2&dir=forward&page=2&total=45");
    });

    it("moves back with the API's previous cursor", () => {
      setUrl("/users?cursor=c3&dir=forward&page=3&total=45");
      const { result } = renderCursor({ cursors: { next: "c4", previous: "c2" } });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination.hasPrevious).toBe(true);
      act(() => pagination.goToPrevious());
      expect(getLastHref("push")).toBe("/users?cursor=c2&dir=back&page=2&total=45");
    });

    it("doesn't go back from the first page, even with a previous cursor", () => {
      const { result } = renderCursor({ cursors: { next: "c2", previous: "c0" } });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination.hasPrevious).toBe(false);
      act(() => pagination.goToPrevious());
      expect(router.push).not.toHaveBeenCalled();
    });

    it("doesn't go forward without a next cursor", () => {
      setUrl("/users?cursor=c4&dir=forward&page=5&total=45");
      const { result } = renderCursor({ cursors: { next: null, previous: "c3" } });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination.hasNext).toBe(false);
      act(() => pagination.goToNext());
      expect(router.push).not.toHaveBeenCalled();
    });

    it("uses the total the URL carries when the API didn't count again", () => {
      setUrl("/users?cursor=c3&dir=forward&page=3&total=45");
      const { result } = renderCursor({
        rowCount: null,
        cursors: { next: "c4", previous: "c2" },
      });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination).toMatchObject({ pageCount: 5, isTotalKnown: true });
      act(() => pagination.goToNext());
      expect(getLastHref("push")).toBe("/users?cursor=c4&dir=forward&page=4&total=45");
    });

    it("counts the pages reached plus one for a next cursor when there's no total", () => {
      setUrl("/users?cursor=c2&dir=forward&page=2");
      const { result } = renderCursor({
        rowCount: null,
        cursors: { next: "c3", previous: "c1" },
      });
      const pagination = getCursorPagination(result.current.pagination);
      expect(pagination).toMatchObject({
        page: 2,
        pageCount: 3,
        isTotalKnown: false,
        hasNext: true,
        hasPrevious: true,
      });
      expect(result.current.range).toBeNull();
      act(() => pagination.goToNext());
      expect(getLastHref("push")).toBe("/users?cursor=c3&dir=forward&page=3");
    });

    it("jumps to the first page", () => {
      setUrl("/users?cursor=c3&dir=forward&page=3&total=45");
      const { result } = renderCursor();
      act(() => getCursorPagination(result.current.pagination).goToFirst());
      expect(getLastHref("push")).toBe("/users");
    });

    it("jumps to the last page, carrying the row count", () => {
      const { result } = renderCursor();
      act(() => getCursorPagination(result.current.pagination).goToLast());
      expect(getLastHref("push")).toBe("/users?dir=last&total=45");
    });

    it("lands a last-page jump on the final page", () => {
      setUrl("/users?dir=last&total=45");
      const { result } = renderCursor({ cursors: { next: null, previous: "c4" } });
      expect(result.current.pagination).toMatchObject({ page: 5, hasPrevious: true });
      expect(result.current.range).toMatchObject({ page: 5, from: 41, to: 45 });
    });
  });

  describe("status", () => {
    it("is results when rows came back", () => {
      expect(renderPaged().result.current.status).toBe("results");
    });

    it("is empty when there's nothing at all", () => {
      expect(renderPaged({ rowCount: 0 }).result.current.status).toBe("empty");
    });

    it("is no-matches when a search leaves nothing", () => {
      setUrl("/users?search=zzz");
      expect(renderPaged({ rowCount: 0 }).result.current.status).toBe("no-matches");
    });

    it("is loading while the list re-renders", () => {
      const { result } = renderPaged(
        {},
        { filterKeys: ["status"], transition: [true, (callback) => callback()] },
      );
      expect(result.current.status).toBe("loading");
      expect(result.current.isPending).toBe(true);
    });
  });

  it("keeps its handlers across a re-render with the same URL and inline options", () => {
    const { result, rerender } = renderHook(() =>
      useListControls(usePagedListParams({ filterKeys: ["status"] }), {
        rowCount: 45,
        search: { label: "Search" },
        filters: [{ key: "status", label: "Status", options: STATUS_OPTIONS }],
        sortOptions: [{ value: "name", label: "Name" }],
        pageSizeOptions: [10, 25],
        cursors: { next: null, previous: null },
      }),
    );
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it("clears search and filters but keeps the sort", () => {
    setUrl("/users?search=ada&status=active&sortBy=name&sortOrder=asc");
    const { result } = renderPaged({
      search: { label: "Search" },
      filters: [{ key: "status", label: "Status", options: STATUS_OPTIONS }],
    });
    expect(result.current.isFiltered).toBe(true);
    act(() => result.current.clearFilters());
    expect(result.current.search?.value).toBe("");
    expect(getLastHref("push")).toBe("/users?sortBy=name&sortOrder=asc");
  });

  it("resets everything the list owns", () => {
    setUrl("/users?search=ada&status=active&sortBy=name&edit=usr_1");
    const { result } = renderPaged({ search: { label: "Search" } });
    act(() => result.current.reset());
    expect(getLastHref("push")).toBe("/users?edit=usr_1");
    expect(result.current.search?.value).toBe("");
  });
});
