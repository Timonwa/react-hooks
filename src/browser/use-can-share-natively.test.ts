import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockMatchMedia } from "../_test-helpers.js";
import { useCanShareNatively } from "../index.js";

function stubNavigator(share?: unknown, canShare?: unknown) {
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  Object.defineProperty(navigator, "canShare", { configurable: true, value: canShare });
}

describe("useCanShareNatively", () => {
  afterEach(() => {
    cleanup();
    stubNavigator(undefined, undefined);
    vi.unstubAllGlobals();
  });

  it("is true on a touch device with navigator.share", () => {
    mockMatchMedia(true);
    stubNavigator(vi.fn());
    const { result } = renderHook(() => useCanShareNatively());
    expect(result.current).toBe(true);
  });

  it("is false on a fine pointer, even with navigator.share", () => {
    mockMatchMedia(false);
    stubNavigator(vi.fn());
    const { result } = renderHook(() => useCanShareNatively());
    expect(result.current).toBe(false);
  });

  it("is false without navigator.share", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useCanShareNatively());
    expect(result.current).toBe(false);
  });

  it("is true for a payload where the browser has no canShare to ask", () => {
    mockMatchMedia(true);
    stubNavigator(vi.fn());
    const { result } = renderHook(() =>
      useCanShareNatively({ url: "https://example.com" }),
    );
    expect(result.current).toBe(true);
  });

  it("is false where matchMedia doesn't exist", () => {
    stubNavigator(vi.fn());
    const { result } = renderHook(() => useCanShareNatively());
    expect(result.current).toBe(false);
  });

  it("defers to canShare for a given payload", () => {
    mockMatchMedia(true);
    const canShare = vi.fn(() => false);
    stubNavigator(vi.fn(), canShare);
    const data = { url: "https://example.com" };
    const { result } = renderHook(() => useCanShareNatively(data));
    expect(result.current).toBe(false);
    expect(canShare).toHaveBeenCalledWith(data);
  });
});
