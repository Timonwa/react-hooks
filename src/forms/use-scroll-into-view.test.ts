import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachRef, mockMatchMedia, stubImmediateRaf } from "../_test-helpers.js";
import { useScrollIntoView } from "../index.js";

// Records the scroll-margin in force at the moment the browser starts scrolling.
function createScrollTarget() {
  const element = document.createElement("div");
  const marginAtScroll: string[] = [];
  element.scrollIntoView = vi.fn(
    () => void marginAtScroll.push(element.style.scrollMargin),
  );
  return { element, marginAtScroll };
}

describe("useScrollIntoView", () => {
  beforeEach(() => stubImmediateRaf());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("scrolls with the configured block and offset", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() =>
      useScrollIntoView({ block: "center", offset: 40 }),
    );
    const { element, marginAtScroll } = createScrollTarget();
    attachRef(result.current.ref, element);

    act(() => result.current.scrollIntoView());
    expect(marginAtScroll).toEqual(["40px"]);
    expect(element.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });

  it("scrolls instantly when the user prefers reduced motion", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useScrollIntoView());
    const { element } = createScrollTarget();
    attachRef(result.current.ref, element);

    act(() => result.current.scrollIntoView());
    // "auto" would follow a page's CSS scroll-behavior: smooth.
    expect(element.scrollIntoView).toHaveBeenCalledWith({
      behavior: "instant",
      block: "start",
    });
  });

  it("defaults to a 24px margin, block start, smooth", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useScrollIntoView());
    const { element, marginAtScroll } = createScrollTarget();
    attachRef(result.current.ref, element);

    act(() => result.current.scrollIntoView());
    expect(marginAtScroll).toEqual(["24px"]);
    expect(element.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
  });

  it("respects an explicit auto behavior", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useScrollIntoView({ behavior: "auto" }));
    const { element } = createScrollTarget();
    attachRef(result.current.ref, element);

    act(() => result.current.scrollIntoView());
    expect(element.scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it("is a no-op when the ref is not attached", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useScrollIntoView());
    expect(() => act(() => result.current.scrollIntoView())).not.toThrow();
  });

  it("puts the element's own scroll-margin back after scrolling", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useScrollIntoView({ offset: 40 }));
    const { element } = createScrollTarget();
    element.style.scrollMargin = "8px";
    attachRef(result.current.ref, element);

    act(() => result.current.scrollIntoView());
    expect(element.style.scrollMargin).toBe("8px");
  });
});
