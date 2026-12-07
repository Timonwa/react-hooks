import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type PagedListQueryMapper, usePagedListParams } from "./index.js";

const nav = vi.hoisted(() => {
  const state = { pathname: "/users", query: "" };
  // Navigating updates the URL, as the real router does once the transition lands.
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

const toSkipTake: PagedListQueryMapper = (p) => ({
  skip: (p.page - 1) * p.limit,
  take: p.limit,
  search: p.search,
  ...p.filters,
});

describe("usePagedListParams", () => {
  beforeEach(() => {
    nav.state.query = "";
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("parses the URL", () => {
    nav.state.query = "page=3&role=admin&edit=usr_1";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    expect(result.current.params).toMatchObject({ page: 3, filters: { role: "admin" } });
  });

  it("isn't dirty just for being on a later page", () => {
    nav.state.query = "page=3";
    const { result } = renderHook(() => usePagedListParams());
    expect(result.current.isDirty).toBe(false);
  });

  it("sets the page, leaving page 1 out of the URL", () => {
    nav.state.query = "role=admin";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.setPage(4));
    expect(lastHref("push")).toBe("/users?role=admin&page=4");
    act(() => result.current.actions.setPage(1));
    expect(lastHref("push")).toBe("/users?role=admin");
  });

  it("clamps a page below 1", () => {
    const { result } = renderHook(() => usePagedListParams());
    act(() => result.current.actions.setPage(-3));
    expect(lastHref("push")).toBe("/users");
  });

  it("returns to page 1 on a filter, search or limit change", () => {
    nav.state.query = "page=5";
    const { result, rerender } = renderHook(() =>
      usePagedListParams({ filterKeys: ["role"], defaultLimit: 20 }),
    );
    act(() => result.current.actions.setFilter("role", "admin"));
    expect(lastHref("push")).toBe("/users?role=admin");
    rerender();

    // Back to where the filter was applied, then a new change: the filter stays undone.
    nav.state.query = "page=5";
    rerender();
    act(() => result.current.actions.setSearch("ada"));
    expect(lastHref("replace")).toBe("/users?search=ada");
    rerender();

    nav.state.query = "page=5";
    rerender();
    act(() => result.current.actions.setLimit(50));
    expect(lastHref("push")).toBe("/users?limit=50");
  });

  it("resets only what the list owns", () => {
    nav.state.query = "page=2&role=admin&search=ada&edit=usr_1";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.reset());
    expect(lastHref("push")).toBe("/users?edit=usr_1");
  });

  it("builds page/limit by default and the API's own names with toQuery", () => {
    nav.state.query = "page=3&role=admin";
    const { result: plain } = renderHook(() =>
      usePagedListParams({ filterKeys: ["role"] }),
    );
    expect(plain.current.queryString).toBe("page=3&limit=10&role=admin");

    const { result: mapped } = renderHook(() =>
      usePagedListParams({ filterKeys: ["role"], defaultLimit: 20, toQuery: toSkipTake }),
    );
    expect(mapped.current.queryString).toBe("skip=40&take=20&role=admin");
  });

  it("can replace history instead of pushing", () => {
    const { result } = renderHook(() => usePagedListParams({ historyMode: "replace" }));
    act(() => result.current.actions.setPage(2));
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(lastHref("replace")).toBe("/users?page=2");
  });

  it("writes a multi-choice filter as one comma-separated param, deduplicated", () => {
    nav.state.query = "page=3";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["status"] }));
    act(() =>
      result.current.actions.setFilterValues("status", ["active", "paused", "active"]),
    );
    expect(lastHref("push")).toBe("/users?status=active%2Cpaused");
  });

  it("removes a multi-choice filter when no values are left", () => {
    nav.state.query = "status=active";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.setFilterValues("status", []));
    expect(lastHref("push")).toBe("/users");
  });

  it("clears search and filters in one step, keeping the sort and others' params", () => {
    nav.state.query = "search=ada&role=admin&sortBy=name&sortOrder=asc&page=4&edit=usr_1";
    const { result } = renderHook(() => usePagedListParams({ filterKeys: ["role"] }));
    act(() => result.current.actions.clearFilters());
    expect(nav.router.push).toHaveBeenCalledTimes(1);
    expect(lastHref("push")).toBe("/users?sortBy=name&sortOrder=asc&edit=usr_1");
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
});
