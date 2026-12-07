import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubVisibility } from "../_test-helpers.js";
import { usePollWhileVisible } from "../index.js";

describe("usePollWhileVisible", () => {
  let visibility: ReturnType<typeof stubVisibility>;
  beforeEach(() => {
    vi.useFakeTimers();
    visibility = stubVisibility("visible");
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const setVisibility = (state: DocumentVisibilityState) =>
    act(() => visibility.change(state));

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

  it("ticks at once on return with shouldTickOnVisible, then waits a full interval", async () => {
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000, { shouldTickOnVisible: true }));
    setVisibility("hidden");
    setVisibility("visible");
    expect(onTick).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(onTick).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("waits for a slow tick to finish before starting the next wait", async () => {
    let finishTick = () => {};
    const onTick = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishTick = resolve;
        }),
    );
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(1);

    // Still in flight: no second request however long it takes.
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onTick).toHaveBeenCalledTimes(1);

    await act(async () => finishTick());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("keeps polling after a tick fails, reporting the error", async () => {
    const reportedErrors: unknown[] = [];
    vi.stubGlobal("reportError", (error: unknown) => reportedErrors.push(error));
    const onTick = vi.fn().mockRejectedValueOnce(new Error("offline"));
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(onTick).toHaveBeenCalledTimes(2);
    expect(reportedErrors).toHaveLength(1);
  });

  it("logs a failed tick where reportError doesn't exist", async () => {
    vi.stubGlobal("reportError", undefined);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = new Error("offline");
    const onTick = vi.fn().mockRejectedValueOnce(failure);
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(consoleErrorSpy).toHaveBeenCalledWith(failure);
  });

  it("doesn't start while the tab is hidden", async () => {
    visibility.set("hidden");
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();
  });

  it("doesn't start while disabled", async () => {
    const onTick = vi.fn();
    renderHook(() => usePollWhileVisible(onTick, 1000, { enabled: false }));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();
  });

  it("waits for the tab to show when enabled while hidden", async () => {
    const onTick = vi.fn();
    const { rerender } = renderHook(
      ({ enabled }) => usePollWhileVisible(onTick, 1000, { enabled }),
      { initialProps: { enabled: false } },
    );
    // Hidden while disabled, so no listener of the hook's own saw it happen.
    setVisibility("hidden");
    rerender({ enabled: true });
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();

    setVisibility("visible");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onTick).toHaveBeenCalledTimes(1);
  });

  it("keeps the clock when the callback changes", async () => {
    const firstOnTick = vi.fn();
    const secondOnTick = vi.fn();
    const { rerender } = renderHook(({ onTick }) => usePollWhileVisible(onTick, 1000), {
      initialProps: { onTick: firstOnTick },
    });
    await act(() => vi.advanceTimersByTimeAsync(600));
    rerender({ onTick: secondOnTick });
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(firstOnTick).not.toHaveBeenCalled();
    expect(secondOnTick).toHaveBeenCalledTimes(1);
  });

  it("stops on unmount", async () => {
    const onTick = vi.fn();
    const { unmount } = renderHook(() => usePollWhileVisible(onTick, 1000));
    unmount();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onTick).not.toHaveBeenCalled();
  });
});
