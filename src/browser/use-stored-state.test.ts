import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
// @ts-expect-error — @types/react-dom isn't a dependency; typed locally below.
import { renderToString as renderToStringUntyped } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchStorageEvent, stubStorage } from "../_test-helpers.js";
import { useStoredState } from "../index.js";

const renderToString = renderToStringUntyped as (node: ReactNode) => string;

describe("useStoredState", () => {
  let local: Storage;
  let session: Storage;
  beforeEach(() => {
    local = stubStorage("localStorage");
    session = stubStorage("sessionStorage");
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("uses the fallback when nothing is stored, and reports loaded", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(1);
    expect(result.current[2]).toBe(true);
  });

  it("renders the fallback, not loaded, on the server", () => {
    local.setItem("count", "5");
    function Probe() {
      const [count, , isLoaded] = useStoredState("count", 1);
      return createElement("span", null, `${count}:${isLoaded}`);
    }
    expect(renderToString(createElement(Probe))).toContain("1:false");
  });

  it("reads a stored value on the first client render", () => {
    local.setItem("count", "5");
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(5);
  });

  it("writes on set, including functional updates", () => {
    const { result } = renderHook(() => useStoredState<string[]>("items", []));
    act(() => result.current[1](["a"]));
    act(() => result.current[1]((items) => [...items, "b"]));
    expect(result.current[0]).toEqual(["a", "b"]);
    expect(local.getItem("items")).toBe('["a","b"]');
  });

  it("doesn't overwrite a stored value with the fallback on mount", () => {
    local.setItem("theme", '"dark"');
    renderHook(() => useStoredState("theme", "light"));
    expect(local.getItem("theme")).toBe('"dark"');
  });

  it("keeps the fallback when the stored value isn't JSON", () => {
    local.setItem("count", "not json");
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(1);
  });

  it("returns the same object across renders while the stored text is unchanged", () => {
    local.setItem("items", '["a"]');
    const { result, rerender } = renderHook(() => useStoredState<string[]>("items", []));
    const firstItems = result.current[0];
    rerender();
    expect(result.current[0]).toBe(firstItems);
  });

  it("passes the stored JSON through parse", () => {
    local.setItem("count", '"7"');
    const { result } = renderHook(() =>
      useStoredState("count", 0, { parse: (raw) => Number(raw) }),
    );
    expect(result.current[0]).toBe(7);
  });

  it("falls back when parse rejects the stored value", () => {
    local.setItem("count", '{"unexpected":true}');
    const { result } = renderHook(() =>
      useStoredState("count", 0, {
        parse: (raw) => {
          if (typeof raw !== "number") throw new TypeError("not a count");
          return raw;
        },
      }),
    );
    expect(result.current[0]).toBe(0);
  });

  it("uses sessionStorage when asked", () => {
    const { result } = renderHook(() =>
      useStoredState("dismissed", false, { storage: "session" }),
    );
    act(() => result.current[1](true));
    expect(session.getItem("dismissed")).toBe("true");
    expect(local.getItem("dismissed")).toBeNull();
  });

  it("follows writes from another tab", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    local.setItem("count", "9");
    act(() => dispatchStorageEvent("count", local));
    expect(result.current[0]).toBe(9);
  });

  it("ignores another tab's write to a different key", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    local.setItem("other", "9");
    act(() => dispatchStorageEvent("other", local));
    expect(result.current[0]).toBe(1);
  });

  it("ignores another tab's write to the other storage area", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    session.setItem("count", "9");
    act(() => dispatchStorageEvent("count", session));
    expect(result.current[0]).toBe(1);
  });

  it("re-reads when the key changes", () => {
    local.setItem("a", "1");
    local.setItem("b", "2");
    const { result, rerender } = renderHook(({ key }) => useStoredState(key, 0), {
      initialProps: { key: "a" },
    });
    expect(result.current[0]).toBe(1);
    rerender({ key: "b" });
    expect(result.current[0]).toBe(2);
  });

  it("keeps two components on the same key in step within one tab", () => {
    const writer = renderHook(() => useStoredState("count", 0));
    const reader = renderHook(() => useStoredState("count", 0));
    act(() => writer.result.current[1](4));
    expect(reader.result.current[0]).toBe(4);
  });

  it("applies several functional updates in one tick in order", () => {
    const { result } = renderHook(() => useStoredState("count", 0));
    act(() => {
      result.current[1]((count) => count + 1);
      result.current[1]((count) => count + 1);
    });
    expect(result.current[0]).toBe(2);
    expect(local.getItem("count")).toBe("2");
  });

  it("keeps a value for this page when storage refuses the write", () => {
    vi.spyOn(local, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const { result } = renderHook(() => useStoredState("count", 0));
    expect(() => act(() => result.current[1](3))).not.toThrow();
    expect(result.current[0]).toBe(3);
  });

  it("uses the fallback without throwing when storage access throws", () => {
    vi.stubGlobal("localStorage", undefined);
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage disabled");
      },
    });
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(1);
    expect(() => act(() => result.current[1](2))).not.toThrow();
    expect(result.current[0]).toBe(2);
  });
});
