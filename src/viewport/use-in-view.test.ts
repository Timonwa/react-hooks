import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useInView } from "../index.js";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

const observers: {
  callback: Callback;
  options?: IntersectionObserverInit;
  disconnected: boolean;
  targets: Element[];
}[] = [];

class FakeIntersectionObserver {
  record: (typeof observers)[number];
  constructor(callback: Callback, options?: IntersectionObserverInit) {
    this.record = { callback, options, disconnected: false, targets: [] };
    observers.push(this.record);
  }
  observe(target: Element) {
    this.record.targets.push(target);
  }
  disconnect() {
    this.record.disconnected = true;
  }
}

function report(isIntersecting: boolean, top = 0) {
  const observer = observers.at(-1);
  act(() =>
    observer?.callback([{ isIntersecting, boundingClientRect: { top } as DOMRect }]),
  );
}

// Renders the hook and attaches its ref, as React does when the element mounts.
function renderAttached(element: Element, options?: Parameters<typeof useInView>[0]) {
  const rendered = renderHook(() => useInView(options));
  act(() => rendered.result.current.ref(element));
  return rendered;
}

describe("useInView", () => {
  let element: HTMLDivElement;

  beforeEach(() => {
    observers.length = 0;
    window.IntersectionObserver =
      FakeIntersectionObserver as unknown as typeof IntersectionObserver;
    element = document.createElement("div");
    element.id = "hero";
    document.body.append(element);
  });
  afterEach(() => {
    cleanup();
    element.remove();
  });

  it("starts false, then follows the observer", () => {
    const { result } = renderAttached(element);
    expect(result.current).toMatchObject({ isInView: false, hasScrolledPast: false });

    report(true);
    expect(result.current.isInView).toBe(true);
    report(false, 800);
    expect(result.current).toMatchObject({ isInView: false, hasScrolledPast: false });
  });

  it("reports scrolled past only when the element left above the viewport", () => {
    const { result } = renderAttached(element);
    report(false, -50);
    expect(result.current).toMatchObject({ isInView: false, hasScrolledPast: true });
  });

  it("finds an element by id", () => {
    renderHook(() => useInView({ targetId: "hero" }));
    expect(observers.at(-1)?.targets).toEqual([element]);
  });

  it("passes rootMargin and threshold through", () => {
    renderAttached(element, { rootMargin: "0px 0px 100% 0px", threshold: [0, 0.5] });
    expect(observers.at(-1)?.options).toEqual({
      rootMargin: "0px 0px 100% 0px",
      threshold: [0, 0.5],
    });
  });

  it("disconnects after the first sighting when once is set", () => {
    const { result } = renderAttached(element, { once: true });
    report(true);
    expect(observers.at(-1)?.disconnected).toBe(true);
    expect(result.current.isInView).toBe(true);
  });

  it("doesn't observe while disabled or when the element is missing", () => {
    renderAttached(element, { enabled: false });
    renderHook(() => useInView({ targetId: "missing" }));
    renderHook(() => useInView());
    expect(observers).toHaveLength(0);
  });

  it("disconnects on unmount", () => {
    const { unmount } = renderAttached(element);
    unmount();
    expect(observers.at(-1)?.disconnected).toBe(true);
  });

  it("starts observing an element that mounts after the hook", () => {
    const { result } = renderHook(() => useInView());
    expect(observers).toHaveLength(0);
    act(() => result.current.ref(element));
    expect(observers.at(-1)?.targets).toEqual([element]);
  });

  it("reports in view where IntersectionObserver is missing", () => {
    // @ts-expect-error -- simulating an environment without the API
    window.IntersectionObserver = undefined;
    const { result } = renderAttached(element);
    expect(result.current.isInView).toBe(true);
  });
});
