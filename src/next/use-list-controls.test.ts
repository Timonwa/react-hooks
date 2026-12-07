import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ListControlsMultiFilter,
  type ListControlsSingleFilter,
  type UseCursorListParamsConfig,
  type UseListControlsConfig,
  type UsePagedListParamsConfig,
  useCursorListParams,
  useListControls,
  usePagedListParams,
} from "./index.js";

const nav = vi.hoisted(() => {
  const state = { pathname: "/users", query: "" };
  const go = (href: string) => {
    state.query = href.split("?")[1] ?? "";
  };
  const router = { push: vi.fn(go), replace: vi.fn(go), back: vi.fn() };
  return { state, router };
});

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.state.pathname,
  useSearchParams: () => new URLSearchParams(nav.state.query),
}));

const lastHref = (method: "push" | "replace") => nav.router[method].mock.lastCall?.[0];

const STATUS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

function renderPaged(
  config: Partial<UseListControlsConfig> = {},
  listConfig: UsePagedListParamsConfig = { filterKeys: ["status", "role"] },
) {
  return renderHook(() =>
    useListControls(usePagedListParams(listConfig), { totalRows: 45, ...config }),
  );
}

function renderCursor(
  config: Partial<UseListControlsConfig> = {},
  listConfig: UseCursorListParamsConfig = {},
) {
  return renderHook(() =>
    useListControls(useCursorListParams(listConfig), { totalRows: 45, ...config }),
  );
}

describe("useListControls", () => {
  beforeEach(() => {
    nav.state.query = "";
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  describe("single-choice filters", () => {
    const filters = [
      { key: "status", label: "Status", options: STATUS, allLabel: "All statuses" },
    ];

    it("offers an 'all' choice first and reads the current value", () => {
      nav.state.query = "status=paused";
      const { result } = renderPaged({ filters });
      const filter = result.current.filters[0] as ListControlsSingleFilter;
      expect(filter.multiple).toBe(false);
      expect(filter.options[0]).toEqual({ value: "all", label: "All statuses" });
      expect(filter.value).toBe("paused");
    });

    it("writes a change to the URL and shows a removable chip", () => {
      nav.state.query = "status=paused";
      const { result } = renderPaged({ filters });
      expect(result.current.activeFilters).toMatchObject([
        { key: "status", value: "paused", valueLabel: "Paused" },
      ]);
      act(() => result.current.activeFilters[0]?.remove());
      expect(lastHref("push")).toBe("/users");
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
  });

  describe("multi-choice filters", () => {
    const filters = [{ key: "status", label: "Status", options: STATUS, multiple: true }];

    it("reads several values, toggles one, and shows a chip per value", () => {
      nav.state.query = "status=active%2Cpaused";
      const { result } = renderPaged({ filters });
      const filter = result.current.filters[0] as ListControlsMultiFilter;
      expect(filter.values).toEqual(["active", "paused"]);
      expect(result.current.activeFilters.map((chip) => chip.valueLabel)).toEqual([
        "Active",
        "Paused",
      ]);
      act(() => filter.toggle("active"));
      expect(lastHref("push")).toBe("/users?status=paused");
    });

    it("removes just the chip's value", () => {
      nav.state.query = "status=active%2Cpaused";
      const { result } = renderPaged({ filters });
      act(() => result.current.activeFilters[1]?.remove());
      expect(lastHref("push")).toBe("/users?status=active");
    });
  });

  describe("search", () => {
    it("searches as you type after a pause, replacing the history entry", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search users" } });
      act(() => result.current.search?.onChange("ada"));
      expect(result.current.search?.value).toBe("ada");
      expect(nav.router.replace).not.toHaveBeenCalled();
      act(() => void vi.advanceTimersByTime(300));
      expect(lastHref("replace")).toBe("/users?search=ada");
    });

    it("waits for Enter in submit mode, and pushes one entry", () => {
      vi.useFakeTimers();
      const { result } = renderPaged({ search: { label: "Search", mode: "submit" } });
      act(() => result.current.search?.onChange("ada"));
      act(() => void vi.advanceTimersByTime(1000));
      expect(nav.router.replace).not.toHaveBeenCalled();
      act(() => result.current.search?.onSubmit());
      expect(lastHref("push")).toBe("/users?search=ada");
    });

    it("stops at maxLength", () => {
      const { result } = renderPaged({ search: { label: "Search", maxLength: 3 } });
      act(() => result.current.search?.onChange("adalovelace"));
      expect(result.current.search?.value).toBe("ada");
    });

    it("keeps letters typed while an earlier search is still reaching the URL", () => {
      vi.useFakeTimers();
      const { result, rerender } = renderPaged({ search: { label: "Search" } });
      act(() => result.current.search?.onChange("ab"));
      act(() => void vi.advanceTimersByTime(300)); // sends "ab"
      act(() => result.current.search?.onChange("abc"));
      nav.state.query = "search=ab"; // the URL catches up with the search we sent
      rerender();
      expect(result.current.search?.value).toBe("abc");
    });

    it("follows a search changed elsewhere, such as Back", () => {
      const { result, rerender } = renderPaged({ search: { label: "Search" } });
      nav.state.query = "search=zoe";
      rerender();
      expect(result.current.search?.value).toBe("zoe");
    });

    it("clears the box and the URL together", () => {
      nav.state.query = "search=ada";
      const { result } = renderPaged({ search: { label: "Search" } });
      act(() => result.current.search?.clear());
      expect(result.current.search?.value).toBe("");
      expect(lastHref("push")).toBe("/users");
    });
  });

  describe("sorting", () => {
    const sortOptions = [
      { value: "name", label: "Name" },
      { value: "createdAt", label: "Created" },
    ];

    it("reports each column header's aria-sort", () => {
      nav.state.query = "sortBy=name&sortOrder=asc";
      const { result } = renderPaged({ sortOptions });
      expect(result.current.sort?.getColumnSort("name")).toMatchObject({
        direction: "asc",
        ariaSort: "ascending",
      });
      expect(result.current.sort?.getColumnSort("email").ariaSort).toBe("none");
    });

    it("sorts an unsorted column ascending and flips a sorted one", () => {
      nav.state.query = "sortBy=name&sortOrder=asc";
      const { result } = renderPaged({ sortOptions });
      act(() => result.current.sort?.getColumnSort("name").toggle());
      expect(lastHref("push")).toBe("/users?sortBy=name");
      act(() => result.current.sort?.getColumnSort("email").toggle());
      expect(lastHref("push")).toBe("/users?sortBy=email&sortOrder=asc");
    });

    it("is absent for a list that can't be sorted", () => {
      expect(renderPaged().result.current.sort).toBeUndefined();
    });
  });

  describe("numbered pages", () => {
    it("counts pages from the total and clamps a jump", () => {
      nav.state.query = "page=2";
      const { result } = renderPaged({ rowsPerPageOptions: [10, 25] });
      const pagination = result.current.pagination;
      expect(pagination).toMatchObject({
        kind: "pages",
        page: 2,
        pageCount: 5,
        rowsPerPage: 10,
      });
      if (pagination.kind !== "pages") throw new Error("expected numbered pages");
      act(() => pagination.onPageChange(99));
      expect(lastHref("push")).toBe("/users?page=5");
    });

    it("gives the range shown", () => {
      nav.state.query = "page=5";
      expect(renderPaged().result.current.range).toEqual({
        page: 5,
        from: 41,
        to: 45,
        total: 45,
      });
    });

    it("changes the page size and returns to page 1", () => {
      nav.state.query = "page=3";
      const { result } = renderPaged({ rowsPerPageOptions: [10, 25] });
      act(() => result.current.pagination.onRowsPerPageChange(25));
      expect(lastHref("push")).toBe("/users?limit=25");
    });
  });

  describe("cursor pages", () => {
    it("moves with the API's cursors and carries the total", () => {
      const { result } = renderCursor({ cursors: { next: "c2", previous: null } });
      const pagination = result.current.pagination;
      if (pagination.kind !== "cursor") throw new Error("expected cursor paging");
      expect(pagination).toMatchObject({
        page: 1,
        pageCount: 5,
        hasNext: true,
        hasPrevious: false,
      });
      act(() => pagination.goToNext());
      expect(lastHref("push")).toBe("/users?cursor=c2&dir=forward&page=2&total=45");
    });

    it("lands a last-page jump on the final page", () => {
      nav.state.query = "dir=last&total=45";
      const { result } = renderCursor({ cursors: { next: null, previous: "c4" } });
      expect(result.current.pagination).toMatchObject({ page: 5, hasPrevious: true });
      expect(result.current.range).toMatchObject({ page: 5, from: 41, to: 45 });
    });
  });

  describe("status", () => {
    it("tells results, no matches and nothing yet apart", () => {
      expect(renderPaged().result.current.status).toBe("results");
      expect(renderPaged({ totalRows: 0 }).result.current.status).toBe("empty");
      nav.state.query = "search=zzz";
      expect(renderPaged({ totalRows: 0 }).result.current.status).toBe("no-matches");
    });

    it("is loading while the list re-renders", () => {
      const { result } = renderPaged(
        {},
        { filterKeys: ["status"], transition: [true, (callback) => callback()] },
      );
      expect(result.current.status).toBe("loading");
      expect(result.current.busy).toBe(true);
    });
  });

  it("clears search and filters but keeps the sort", () => {
    nav.state.query = "search=ada&status=active&sortBy=name&sortOrder=asc";
    const { result } = renderPaged({
      search: { label: "Search" },
      filters: [{ key: "status", label: "Status", options: STATUS }],
    });
    expect(result.current.isFiltered).toBe(true);
    act(() => result.current.clearFilters());
    expect(result.current.search?.value).toBe("");
    expect(lastHref("push")).toBe("/users?sortBy=name&sortOrder=asc");
  });

  it("resets everything the list owns", () => {
    nav.state.query = "search=ada&status=active&sortBy=name&edit=usr_1";
    const { result } = renderPaged({ search: { label: "Search" } });
    act(() => result.current.reset());
    expect(lastHref("push")).toBe("/users?edit=usr_1");
  });
});
