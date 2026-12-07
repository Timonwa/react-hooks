import { cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { mockObjectUrls } from "../_test-helpers.js";
import { useObjectUrlMap } from "../index.js";

// Stable accessors, as the hook's contract requires.
type Item = { id: string; file: File };
const getId = (item: Item) => item.id;
const getFile = (item: Item) => item.file;
const makeItem = (id: string): Item => ({
  id,
  file: new File(["x"], `${id}.png`, { type: "image/png" }),
});

describe("useObjectUrlMap", () => {
  afterEach(cleanup);

  it("creates one URL per keyed file and revokes them on unmount", () => {
    const revoked = mockObjectUrls();
    const items: readonly Item[] = [makeItem("a")];
    const { result, unmount } = renderHook(() => useObjectUrlMap(items, getId, getFile));
    expect(result.current.a).toBe("blob:0");
    unmount();
    expect(revoked).toEqual(["blob:0"]);
  });

  it("returns an empty map for an empty list", () => {
    mockObjectUrls();
    const { result } = renderHook(() => useObjectUrlMap([] as Item[], getId, getFile));
    expect(result.current).toEqual({});
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("creates URLs only for newly added items", () => {
    mockObjectUrls();
    const a = makeItem("a");
    const b = makeItem("b");
    const { result, rerender } = renderHook(
      ({ items }) => useObjectUrlMap(items, getId, getFile),
      { initialProps: { items: [a] } },
    );
    expect(result.current).toEqual({ a: "blob:0" });

    rerender({ items: [a, b] });
    expect(result.current).toEqual({ a: "blob:0", b: "blob:1" });
    // "a" was already tracked — no second URL for it.
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
  });

  it("revokes and drops only the item that left the list", () => {
    const revoked = mockObjectUrls();
    const a = makeItem("a");
    const b = makeItem("b");
    const { result, rerender } = renderHook(
      ({ items }) => useObjectUrlMap(items, getId, getFile),
      { initialProps: { items: [a, b] } },
    );
    expect(result.current).toEqual({ a: "blob:0", b: "blob:1" });

    rerender({ items: [b] });
    expect(result.current).toEqual({ b: "blob:1" });
    expect(revoked).toEqual(["blob:0"]);
  });

  it("never hands out a revoked URL under Strict Mode's remount", () => {
    const revoked = mockObjectUrls();
    const items = [makeItem("a"), makeItem("b")];
    const { result } = renderHook(() => useObjectUrlMap(items, getId, getFile), {
      wrapper: StrictMode,
    });
    const live = Object.values(result.current);
    expect(live).toHaveLength(2);
    for (const url of live) expect(revoked).not.toContain(url);
  });
});
