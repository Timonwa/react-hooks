import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLastHref, router, setUrl } from "./_test-navigation.js";
import { useCursorListParams } from "./index.js";

vi.mock(
  "next/navigation",
  async () => (await import("./_test-navigation.js")).navigationMock,
);

describe("useCursorListParams", () => {
  beforeEach(() => {
    setUrl("/events");
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("parses the URL with the given options", () => {
    setUrl("/events?status=live&search=jazz&panel=edit");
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

  it("fills a filter's default, which isn't dirty, and reads all as no filter", () => {
    const options = { filterKeys: ["status"], filterDefaults: { status: "live" } };
    const { result } = renderHook(() => useCursorListParams(options));
    expect(result.current.params.filters).toEqual({ status: "live" });
    expect(result.current.queryString).toContain("status=live");
    expect(result.current.isDirty).toBe(false);

    act(() => result.current.actions.setFilter("status", "all"));
    expect(getLastHref("push")).toBe("/events?status=all");
    expect(result.current.params.filters).toEqual({});
    expect(result.current.queryString).not.toContain("status");
    expect(result.current.isDirty).toBe(true);
  });

  it("pushes a filter, returns to page 1 and keeps others' params", () => {
    setUrl("/events?panel=edit&dir=forward&cursor=abc&page=3&total=40");
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.setFilter("status", "live"));
    expect(getLastHref("push")).toBe("/events?panel=edit&status=live");
  });

  it("leaves the no-filter value and a filter's own default out of the URL", () => {
    setUrl("/events?status=live");
    const { result } = renderHook(() =>
      useCursorListParams({
        filterKeys: ["status", "view"],
        filterDefaults: { view: "grid" },
      }),
    );
    act(() => result.current.actions.setFilters({ status: "all", view: "grid" }));
    expect(getLastHref("push")).toBe("/events");
  });

  it("replaces history for live search", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.setSearch("ja"));
    expect(getLastHref("replace")).toBe("/events?search=ja");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("pushes for submitted search", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.submitSearch("jazz"));
    expect(getLastHref("push")).toBe("/events?search=jazz");
  });

  it("respects historyMode replace", () => {
    const { result } = renderHook(() => useCursorListParams({ historyMode: "replace" }));
    act(() => result.current.actions.setLimit(20));
    expect(router.push).not.toHaveBeenCalled();
    expect(getLastHref("replace")).toBe("/events?limit=20");
  });

  it("drops defaults from the URL", () => {
    setUrl("/events?limit=20");
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.setSort("createdAt", "desc"));
    act(() => result.current.actions.setLimit(10));
    expect(getLastHref("push")).toBe("/events");
  });

  it("keeps both of two updates made in the same tick", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => {
      result.current.actions.setLimit(20);
      result.current.actions.setSort("name", "asc");
    });
    expect(getLastHref("push")).toBe("/events?limit=20&sortBy=name&sortOrder=asc");
  });

  it("pages forward by cursor, carrying the total", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToNext("c2", 41));
    expect(getLastHref("push")).toBe("/events?cursor=c2&dir=forward&page=2&total=41");
  });

  it("pages back by cursor from a later page", () => {
    setUrl("/events?cursor=c2&dir=forward&page=2&total=41");
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToPrevious("c1", 41));
    expect(getLastHref("push")).toBe("/events?cursor=c1&dir=back&total=41");
  });

  it("jumps to the last page", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToLast(41));
    expect(getLastHref("push")).toBe("/events?dir=last&total=41");
  });

  it("returns to the first page, dropping the cursor but keeping filters", () => {
    setUrl("/events?status=live&cursor=c3&dir=forward&page=4&total=41");
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.goToFirst());
    expect(getLastHref("push")).toBe("/events?status=live");
  });

  it("ignores a missing cursor", () => {
    const { result } = renderHook(() => useCursorListParams());
    act(() => result.current.actions.goToNext(null));
    act(() => result.current.actions.goToPrevious(null));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("resets only what the list owns", () => {
    setUrl("/events?panel=edit&status=live&search=jazz&limit=20&cursor=c&dir=forward");
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    act(() => result.current.actions.reset());
    expect(getLastHref("push")).toBe("/events?panel=edit");
  });

  it("builds the API query string", () => {
    setUrl("/events?status=live");
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    expect(result.current.queryString).toBe(
      "limit=10&sortBy=createdAt&sortOrder=desc&status=live",
    );
  });

  it("navigates inside a transition shared with the page", () => {
    const startTransition = vi.fn((callback: () => void) => callback());
    const { result } = renderHook(() =>
      useCursorListParams({ transition: [true, startTransition] }),
    );
    expect(result.current.isPending).toBe(true);
    act(() => result.current.actions.setLimit(20));
    expect(startTransition).toHaveBeenCalledTimes(1);
    expect(getLastHref("push")).toBe("/events?limit=20");
  });

  it("types filter keys from filterKeys", () => {
    const { result } = renderHook(() => useCursorListParams({ filterKeys: ["status"] }));
    // @ts-expect-error — "stauts" isn't one of the list's filter keys.
    result.current.actions.setFilter("stauts", "live");
  });
});
