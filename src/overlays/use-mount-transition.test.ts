import { act, cleanup, renderHook } from "@testing-library/react";
import { type TransitionEvent, useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockMatchMedia, stubImmediateRaf } from "../_test-helpers.js";
import { useMountTransition } from "../index.js";

const transitionEndEvent = (target: HTMLElement, currentTarget: HTMLElement) =>
  ({ target, currentTarget }) as unknown as TransitionEvent<HTMLElement>;

function renderTransition(initialOpen: boolean, options?: { exitTimeoutMs?: number }) {
  return renderHook(({ open }) => useMountTransition(open, options), {
    initialProps: { open: initialOpen },
  });
}

describe("useMountTransition", () => {
  beforeEach(() => {
    stubImmediateRaf();
    mockMatchMedia(false);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("mounts on open, shows a frame later, and unmounts after the exit transition", () => {
    const { result, rerender } = renderTransition(false);
    expect(result.current.isMounted).toBe(false);

    rerender({ open: true });
    expect(result.current.isMounted).toBe(true);
    expect(result.current.isShown).toBe(true);

    rerender({ open: false });
    expect(result.current.isMounted).toBe(true); // stays mounted through the exit
    expect(result.current.isShown).toBe(false);

    const panel = document.createElement("div");
    act(() => result.current.onTransitionEnd(transitionEndEvent(panel, panel)));
    expect(result.current.isMounted).toBe(false);
  });

  it("renders mounted (and, a stubbed frame later, shown) when initially open", () => {
    const { result } = renderTransition(true);
    expect(result.current.isMounted).toBe(true);
    expect(result.current.isShown).toBe(true);
  });

  it("ignores transitionend events bubbling up from children", () => {
    const { result, rerender } = renderTransition(true);
    rerender({ open: false });

    const panel = document.createElement("div");
    const child = document.createElement("span");
    act(() => result.current.onTransitionEnd(transitionEndEvent(child, panel)));
    expect(result.current.isMounted).toBe(true);
  });

  it("cancels the exit when reopened before the transition ends", () => {
    const { result, rerender } = renderTransition(true);
    rerender({ open: false });
    rerender({ open: true });
    expect(result.current.isMounted).toBe(true);
    expect(result.current.isShown).toBe(true);

    // The interrupted exit's transitionend still fires — it must not unmount.
    const panel = document.createElement("div");
    act(() => result.current.onTransitionEnd(transitionEndEvent(panel, panel)));
    expect(result.current.isMounted).toBe(true);
  });

  it("unmounts in the closing render when the user prefers reduced motion", () => {
    mockMatchMedia(true);
    const committedMountStates: boolean[] = [];
    const { rerender } = renderHook(
      ({ open }) => {
        const transition = useMountTransition(open);
        useLayoutEffect(() => {
          committedMountStates.push(transition.isMounted);
        });
        return transition;
      },
      { initialProps: { open: true } },
    );
    committedMountStates.length = 0;
    rerender({ open: false });
    // Never committed as mounted while closed: no frame of an invisible panel.
    expect(committedMountStates).toEqual([false]);
  });

  it("unmounts after the timeout when no transitionend arrives", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderTransition(true, { exitTimeoutMs: 400 });
    rerender({ open: false });
    act(() => void vi.advanceTimersByTime(399));
    expect(result.current.isMounted).toBe(true);
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current.isMounted).toBe(false);
  });

  it("waits while another of the element's transitions is still running", () => {
    const { result, rerender } = renderTransition(true);
    rerender({ open: false });
    const panel = document.createElement("div");
    let isRunning = true;
    panel.getAnimations = () =>
      (isRunning ? [{ playState: "running" }] : []) as unknown as Animation[];

    act(() => result.current.onTransitionEnd(transitionEndEvent(panel, panel)));
    expect(result.current.isMounted).toBe(true);
    isRunning = false;
    act(() => result.current.onTransitionEnd(transitionEndEvent(panel, panel)));
    expect(result.current.isMounted).toBe(false);
  });
});
