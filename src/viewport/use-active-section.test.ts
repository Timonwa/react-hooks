import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { stubImmediateRaf } from "../_test-helpers.js";
import { useActiveSection } from "../index.js";

const tops: Record<string, number> = {};

function addSection(id: string, top: number) {
  const element = document.createElement("section");
  element.id = id;
  tops[id] = top;
  element.getBoundingClientRect = () => ({ top: tops[id] }) as DOMRect;
  document.body.append(element);
}

function scrollTo(next: Record<string, number>) {
  Object.assign(tops, next);
  act(() => void window.dispatchEvent(new Event("scroll")));
}

function setPageHeight(scrollHeight: number) {
  Object.defineProperty(document.documentElement, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
}

describe("useActiveSection", () => {
  beforeEach(() => {
    stubImmediateRaf();
    // jsdom reports a zero-height page, which reads as "scrolled to the bottom".
    setPageHeight(10_000);
    addSection("intro", 0);
    addSection("setup", 600);
    addSection("usage", 1200);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("picks the last section whose top has passed the reading line", () => {
    const { result } = renderHook(() => useActiveSection(["intro", "setup", "usage"]));
    expect(result.current).toBe("intro");

    scrollTo({ intro: -700, setup: -100, usage: 500 });
    expect(result.current).toBe("setup");
  });

  it("is null before the first section reaches the line", () => {
    tops.intro = 400;
    const { result } = renderHook(() => useActiveSection(["intro", "setup"]));
    expect(result.current).toBeNull();
  });

  it("honors a custom offset", () => {
    tops.setup = 250;
    const { result } = renderHook(() =>
      useActiveSection(["intro", "setup"], { offset: 300 }),
    );
    expect(result.current).toBe("setup");
  });

  it("gives the last section to a page scrolled to the bottom", () => {
    setPageHeight(0);
    const { result } = renderHook(() => useActiveSection(["intro", "setup", "usage"]));
    expect(result.current).toBe("usage");
  });

  it("ignores ids with no element on the page", () => {
    setPageHeight(0);
    const { result } = renderHook(() => useActiveSection(["intro", "missing"]));
    expect(result.current).toBe("intro");
  });

  it("keeps the literal id union in its return type", () => {
    const { result } = renderHook(() => useActiveSection(["intro", "setup"] as const));
    expectTypeOf(result.current).toEqualTypeOf<"intro" | "setup" | null>();
    expect(result.current).toBe("intro");
  });

  it("stops listening on unmount", () => {
    const { result, unmount } = renderHook(() => useActiveSection(["intro", "setup"]));
    unmount();
    scrollTo({ intro: -700, setup: -100 });
    expect(result.current).toBe("intro");
  });
});
