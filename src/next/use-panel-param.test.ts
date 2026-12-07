import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePanelParam } from "./index.js";

const nav = vi.hoisted(() => {
  const state = { pathname: "/albums", query: "" };
  const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
  return { state, router };
});

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.state.pathname,
  useSearchParams: () => new URLSearchParams(nav.state.query),
}));

describe("usePanelParam", () => {
  beforeEach(() => {
    nav.state.query = "";
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("reads the open value from the URL", () => {
    nav.state.query = "album=alb_1";
    const { result } = renderHook(() => usePanelParam("album"));
    expect(result.current).toMatchObject({ value: "alb_1", isOpen: true });
  });

  it("is closed without the param", () => {
    const { result } = renderHook(() => usePanelParam("album"));
    expect(result.current).toMatchObject({ value: null, isOpen: false });
  });

  it("builds an href that keeps the other params", () => {
    nav.state.query = "status=live&page=2";
    const { result } = renderHook(() => usePanelParam("album"));
    expect(result.current.hrefFor("alb_2")).toBe(
      "/albums?status=live&page=2&album=alb_2",
    );
  });

  it("pushes on open and goes back on close", () => {
    const { result, rerender } = renderHook(() => usePanelParam("album"));
    act(() => result.current.open("alb_1"));
    expect(nav.router.push).toHaveBeenCalledWith("/albums?album=alb_1", {
      scroll: false,
    });

    nav.state.query = "album=alb_1";
    rerender();
    act(() => result.current.close());
    expect(nav.router.back).toHaveBeenCalledTimes(1);
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it("writes 1 for a panel opened without a value", () => {
    const { result } = renderHook(() => usePanelParam("import"));
    act(() => result.current.open());
    expect(nav.router.push).toHaveBeenCalledWith("/albums?import=1", { scroll: false });
  });

  it("replaces on close when the panel was deep-linked", () => {
    nav.state.query = "status=live&album=alb_1";
    const { result } = renderHook(() => usePanelParam("album"));
    act(() => result.current.close());
    expect(nav.router.back).not.toHaveBeenCalled();
    expect(nav.router.replace).toHaveBeenCalledWith("/albums?status=live", {
      scroll: false,
    });
  });

  it("does nothing on close when already closed", () => {
    const { result } = renderHook(() => usePanelParam("album"));
    act(() => result.current.close());
    expect(nav.router.back).not.toHaveBeenCalled();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it("replaces rather than pushes when switching what's open", () => {
    nav.state.query = "album=alb_1";
    const { result } = renderHook(() => usePanelParam("album"));
    act(() => result.current.open("alb_2"));
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(nav.router.replace).toHaveBeenCalledWith("/albums?album=alb_2", {
      scroll: false,
    });
  });
});
