import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePollWhileVisible } from "../index.js";

let visibility: DocumentVisibilityState = "visible";

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

describe("usePollWhileVisible", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    visibility = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibility,
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("ticks on the interval while visible", async () => {
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).toHaveBeenCalledTimes(3);
  });

  it("pauses while hidden and resumes when visible", async () => {
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000));
    setVisibility("hidden");
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onTick).not.toHaveBeenCalled();

    setVisibility("visible");
    expect(onTick).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(1);
  });

  it("ticks at once on return when tickOnVisible is set, then waits a full interval", async () => {
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000, { tickOnVisible: true }));
    setVisibility("hidden");
    setVisibility("visible");
    expect(onTick).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(onTick).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("waits for a slow tick to finish before starting the next wait", async () => {
    let finish = () => {};
    const onTick = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(1);

    // Still in flight: no second request however long it takes.
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onTick).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("keeps polling after a tick fails", async () => {
    const errors: unknown[] = [];
    vi.stubGlobal("reportError", (error: unknown) => errors.push(error));
    const onTick = vi.fn().mockRejectedValueOnce(new Error("offline"));
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(onTick).toHaveBeenCalledTimes(2);
    expect(errors).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it("doesn't start hidden, or while disabled", async () => {
    const onTick = vi.fn();
    visibility = "hidden";
    renderHook(() => usePollWhileVisible(onTick, 1000));
    visibility = "visible";
    renderHook(() => usePollWhileVisible(onTick, 1000, { enabled: false }));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();
  });

  it("keeps the clock when the callback changes", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onTick }) => usePollWhileVisible(onTick, 1000), {
      initialProps: { onTick: first },
    });
    await act(() => vi.advanceTimersByTimeAsync(600));
    rerender({ onTick: second });
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("stops on unmount", async () => {
    const onTick = vi.fn();
    const { unmount } = renderHook(() => usePollWhileVisible(onTick, 1000));
    unmount();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();
  });
});
