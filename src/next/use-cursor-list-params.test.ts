import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCursorListParams } from "./index.js";

const nav = vi.hoisted(() => {
  const state = { pathname: "/events", query: "" };
  const router = {
    push: vi.fn((href: string) => {
      state.query = href.split("?")[1] ?? "";
    }),
    replace: vi.fn((href: string) => {
      state.query = href.split("?")[1] ?? "";
    }),
    back: vi.fn(),
  };
  return { state, router };
});

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.state.pathname,
  useSearchParams: () => new URLSearchParams(nav.state.query),
}));

const lastHref = (method: "push" | "replace") => nav.router[method].mock.lastCall?.[0];

describe("useCursorListParams", () => {
  beforeEach(() => {
    nav.state.query = "";
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("parses the URL with the given config", () => {
    nav.state.query = "status=live&search=jazz&panel=edit";
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    expect(result.current.params).toMatchObject({
      search: "jazz",
      filters: { status: "live" },
    });
    expect(result.current.isDirty).toBe(true);
  });

  it("is clean on defaults", () => {
    const { result } = renderHook(() => useCursorListParams());
    expect(result.current.isDirty).toBe(false);
  });

  it("pushes a filter, returns to page 1 and keeps others' params", () => {
    nav.state.query = "panel=edit&dir=forward&cursor=abc&page=3&total=40";
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.setFilter("status", "live"));
    expect(lastHref("push")).toBe("/events?panel=edit&status=live");
  });

  it("leaves the no-filter value and a filter's own default out of the URL", () => {
    nav.state.query = "status=live";
    const { result } = renderHook(() =>
      useCursorListParams({
        filterKeys: ["status", "view"],
        filterDefaults: { view: "grid" },
      }),
    );
    act(() => result.current.actions.setFilters({ status: "all", view: "grid" }));
    expect(lastHref("push")).toBe("/events");
  });

  it("replaces history for live search, pushes for submitted search", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.setSearch("ja"));
    expect(lastHref("replace")).toBe("/events?search=ja");
    act(() => result.current.actions.submitSearch("jazz"));
    expect(lastHref("push")).toBe("/events?search=jazz");
  });

  it("respects historyMode replace", () => {
    const { result } = renderHook(() => useCursorListParams({ historyMode: "replace" }));
    act(() => result.current.actions.setLimit(20));
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(lastHref("replace")).toBe("/events?limit=20");
  });

  it("drops defaults from the URL", () => {
    nav.state.query = "limit=20";
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.setSort("createdAt", "desc"));
    act(() => result.current.actions.setLimit(10));
    expect(lastHref("push")).toBe("/events");
  });

  it("keeps both of two updates made in the same tick", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => {
      result.current.actions.setLimit(20);
      result.current.actions.setSort("name", "asc");
    });
    expect(lastHref("push")).toBe("/events?limit=20&sortBy=name&sortOrder=asc");
  });

  it("pages forward and back by cursor, carrying the total", () => {
    const { result, rerender } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToNext("c2", 41));
    expect(lastHref("push")).toBe("/events?cursor=c2&dir=forward&page=2&total=41");
    rerender();
    act(() => result.current.actions.goToPrevious("c1", 41));
    expect(lastHref("push")).toBe("/events?cursor=c1&dir=back&total=41");
    act(() => result.current.actions.goToLast(41));
    expect(lastHref("push")).toBe("/events?dir=last&total=41");
  });

  it("ignores a missing cursor", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToNext(null));
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it("resets only what the list owns", () => {
    nav.state.query = "panel=edit&status=live&search=jazz&limit=20&cursor=c&dir=forward";
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.reset());
    expect(lastHref("push")).toBe("/events?panel=edit");
  });

  it("builds the API query string", () => {
    nav.state.query = "status=live";
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    expect(result.current.queryString).toBe(
      "limit=10&sortBy=createdAt&sortOrder=desc&status=live",
    );
  });
});
