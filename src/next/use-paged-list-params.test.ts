import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLastHref, router, setUrl } from "./_test-navigation.js";
import { type PagedListQueryMapper, usePagedListParams } from "./index.js";

vi.mock(
  "next/navigation",
  async () => (await import("./_test-navigation.js")).navigationMock,
);

const toSkipTake: PagedListQueryMapper = (params) => ({
  skip: (params.page - 1) * params.limit,
  take: params.limit,
  search: params.search,
  ...params.filters,
});

describe("usePagedListParams", () => {
  beforeEach(() => {
    setUrl("/users");
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("parses the URL", () => {
    setUrl("/users?page=3&role=admin&edit=usr_1");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    expect(result.current.params).toMatchObject({ page: 3, filters: { role: "admin" } });
  });

  it("isn't dirty just for being on a later page", () => {
    setUrl("/users?page=3");
    const { result } = renderHook(() => usePagedListParams());
    expect(result.current.isDirty).toBe(false);
  });

  it("isn't dirty on a filter's default, but is once all is chosen over it", () => {
    const options = { filterKeys: ["role"], filterDefaults: { role: "member" } };
    const { result } = renderHook(() => usePagedListParams(options));
    expect(result.current.params.filters).toEqual({ role: "member" });
    expect(result.current.isDirty).toBe(false);
    act(() => result.current.actions.setFilter("role", "all"));
    expect(result.current.params.filters).toEqual({});
    expect(result.current.isDirty).toBe(true);
  });

  it("sets the page, leaving page 1 out of the URL", () => {
    setUrl("/users?role=admin");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.setPage(4));
    expect(getLastHref("push")).toBe("/users?role=admin&page=4");
    act(() => result.current.actions.setPage(1));
    expect(getLastHref("push")).toBe("/users?role=admin");
  });

  it("clamps a page below 1", () => {
    const { result } = renderHook(() => usePagedListParams());
    act(() => result.current.actions.setPage(-3));
    expect(getLastHref("push")).toBe("/users");
  });

  it("goes to page 1 for a NaN page", () => {
    setUrl("/users?page=3");
    const { result } = renderHook(() => usePagedListParams());
    act(() => result.current.actions.setPage(Number.NaN));
    expect(getLastHref("push")).toBe("/users");
  });

  it("returns to page 1 on a filter change", () => {
    setUrl("/users?page=5");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.setFilter("role", "admin"));
    expect(getLastHref("push")).toBe("/users?role=admin");
  });

  it("returns to page 1 on a search or limit change, after Back undid a filter", () => {
    setUrl("/users?page=5");
    const { result } = renderHook(() =>
      usePagedListParams({ filterKeys: ["role"], defaultLimit: 20 }),
    );
    act(() => result.current.actions.setFilter("role", "admin"));

    // Back to where the filter was applied, then a new change: the filter stays undone.
    act(() => setUrl("/users?page=5"));
    act(() => result.current.actions.setSearch("ada"));
    expect(getLastHref("replace")).toBe("/users?search=ada");

    act(() => setUrl("/users?page=5"));
    act(() => result.current.actions.setLimit(50));
    expect(getLastHref("push")).toBe("/users?limit=50");
  });

  it("resets only what the list owns", () => {
    setUrl("/users?page=2&role=admin&search=ada&edit=usr_1");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.reset());
    expect(getLastHref("push")).toBe("/users?edit=usr_1");
  });

  it("builds page and limit by default", () => {
    setUrl("/users?page=3&role=admin");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    expect(result.current.queryString).toBe("page=3&limit=10&role=admin");
  });

  it("builds the API's own names with toQuery", () => {
    setUrl("/users?page=3&role=admin");
    const { result } = renderHook(() =>
      usePagedListParams({ filterKeys: ["role"], defaultLimit: 20, toQuery: toSkipTake }),
    );
    expect(result.current.queryString).toBe("skip=40&take=20&role=admin");
  });

  it("can replace history instead of pushing", () => {
    const { result } = renderHook(() => usePagedListParams({ historyMode: "replace" }));
    act(() => result.current.actions.setPage(2));
    expect(router.push).not.toHaveBeenCalled();
    expect(getLastHref("replace")).toBe("/users?page=2");
  });

  it("writes a multi-choice filter as one comma-separated param, deduplicated", () => {
    setUrl("/users?page=3");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["status"] }));
    act(() =>
      result.current.actions.setFilterValues("status", ["active", "paused", "active"]),
    );
    expect(getLastHref("push")).toBe("/users?status=active%2Cpaused");
  });

  it("removes a multi-choice filter when no values are left", () => {
    setUrl("/users?status=active");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.setFilterValues("status", []));
    expect(getLastHref("push")).toBe("/users");
  });

  it("writes all when a defaulted multi-choice filter is emptied", () => {
    setUrl("/users?status=paused");
    const { result } = renderHook(() =>
      usePagedListParams({
        filterKeys: ["status"],
        filterDefaults: { status: "active" },
      }),
    );
    act(() => result.current.actions.setFilterValues("status", []));
    expect(getLastHref("push")).toBe("/users?status=all");
  });

  it("clears search and filters in one step, keeping the sort and others' params", () => {
    setUrl("/users?search=ada&role=admin&sortBy=name&sortOrder=asc&page=4&edit=usr_1");
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.clearFilters());
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(getLastHref("push")).toBe("/users?sortBy=name&sortOrder=asc&edit=usr_1");
  });

  it("reports how filters map to the URL, for controls built on top", () => {
    const { result } = renderHook(() =>
      usePagedListParams({ filterKeys: ["view"], filterDefaults: { view: "grid" } }),
    );
    expect(result.current.filterSettings).toEqual({
      noFilterValue: "all",
      filterDefaults: { view: "grid" },
    });
  });

  it("navigates inside a transition shared with the page", () => {
    const startTransition = vi.fn((callback: () => void) => callback());
    const { result } = renderHook(() =>
      usePagedListParams({ transition: [false, startTransition] }),
    );
    expect(result.current.isPending).toBe(false);
    act(() => result.current.actions.setPage(2));
    expect(startTransition).toHaveBeenCalledTimes(1);
    expect(getLastHref("push")).toBe("/users?page=2");
  });
});
