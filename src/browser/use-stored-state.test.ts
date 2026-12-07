import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { stubStorage } from "../_test-helpers.js";
import { useStoredState } from "../index.js";

// jsdom's StorageEvent rejects a stub storageArea in its init dictionary.
function storageEvent(key: string, storageArea: Storage) {
  const event = new StorageEvent("storage", { key });
  Object.defineProperty(event, "storageArea", { value: storageArea });
  return event;
}

describe("useStoredState", () => {
  let local: Storage;
  let session: Storage;
  beforeEach(() => {
    local = stubStorage("localStorage");
    session = stubStorage("sessionStorage");
  });
  afterEach(cleanup);

  it("uses the fallback when nothing is stored, and reports loaded", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(1);
    expect(result.current[2]).toBe(true);
  });

  it("reads a stored value after mount", () => {
    localStorage.setItem("count", "5");
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(5);
  });

  it("writes on set, including functional updates", () => {
    const { result } = renderHook(() => useStoredState<string[]>("items", []));
    act(() => result.current[1](["a"]));
    act(() => result.current[1]((items) => [...items, "b"]));
    expect(result.current[0]).toEqual(["a", "b"]);
    expect(localStorage.getItem("items")).toBe('["a","b"]');
  });

  it("doesn't overwrite a stored value with the fallback on mount", () => {
    localStorage.setItem("theme", '"dark"');
    renderHook(() => useStoredState("theme", "light"));
    expect(localStorage.getItem("theme")).toBe('"dark"');
  });

  it("keeps the fallback when the stored value isn't JSON", () => {
    localStorage.setItem("count", "not json");
    const { result } = renderHook(() => useStoredState("count", 1));
    expect(result.current[0]).toBe(1);
  });

  it("uses sessionStorage when asked", () => {
    const { result } = renderHook(() =>
      useStoredState("dismissed", false, { storage: "session" }),
    );
    act(() => result.current[1](true));
    expect(sessionStorage.getItem("dismissed")).toBe("true");
    expect(localStorage.getItem("dismissed")).toBeNull();
  });

  it("follows writes from another tab", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    localStorage.setItem("count", "9");
    act(() => void window.dispatchEvent(storageEvent("count", local)));
    expect(result.current[0]).toBe(9);
  });

  it("ignores other keys and other storage areas", () => {
    const { result } = renderHook(() => useStoredState("count", 1));
    localStorage.setItem("count", "9");
    act(() => {
      window.dispatchEvent(storageEvent("other", local));
      window.dispatchEvent(storageEvent("count", session));
    });
    expect(result.current[0]).toBe(1);
  });

  it("re-reads when the key changes", () => {
    localStorage.setItem("a", "1");
    localStorage.setItem("b", "2");
    const { result, rerender } = renderHook(({ key }) => useStoredState(key, 0), {
      initialProps: { key: "a" },
    });
    expect(result.current[0]).toBe(1);
    rerender({ key: "b" });
    expect(result.current[0]).toBe(2);
  });

  it("keeps two components on the same key in step within one tab", () => {
    const first = renderHook(() => useStoredState("count", 0));
    const second = renderHook(() => useStoredState("count", 0));
    act(() => first.result.current[1](4));
    expect(second.result.current[0]).toBe(4);
  });

  it("applies several functional updates in one tick in order", () => {
    const { result } = renderHook(() => useStoredState("count", 0));
    act(() => {
      result.current[1]((n) => n + 1);
      result.current[1]((n) => n + 1);
    });
    expect(result.current[0]).toBe(2);
    expect(local.getItem("count")).toBe("2");
  });
});
