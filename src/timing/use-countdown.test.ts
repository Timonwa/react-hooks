import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubVisibility } from "../_test-helpers.js";
import { useCountdown } from "../index.js";

describe("useCountdown", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("counts down each second and reports completion", () => {
    const { result } = renderHook(() => useCountdown(3));
    act(() => result.current.start());
    expect(result.current.remainingSeconds).toBe(3);
    expect(result.current.isActive).toBe(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isActive).toBe(false);
  });

  it("is idle until start() is called", () => {
    const { result } = renderHook(() => useCountdown(10));
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isActive).toBe(false);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.remainingSeconds).toBe(0);
  });

  it("formats the remaining seconds as M:SS with padded seconds", () => {
    const { result } = renderHook(() => useCountdown(65));
    expect(result.current.formatted).toBe("0:00");
    act(() => result.current.start());
    expect(result.current.formatted).toBe("1:05");
    act(() => vi.advanceTimersByTime(6000));
    expect(result.current.formatted).toBe("0:59");
  });

  it("start() mid-run restarts from the full duration", () => {
    const { result } = renderHook(() => useCountdown(5));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.remainingSeconds).toBe(3);
    act(() => result.current.start());
    expect(result.current.remainingSeconds).toBe(5);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isActive).toBe(false);
  });

  it("start() uses the latest duration after a prop change", () => {
    const { result, rerender } = renderHook(
      ({ durationSeconds }) => useCountdown(durationSeconds),
      { initialProps: { durationSeconds: 3 } },
    );
    rerender({ durationSeconds: 8 });
    act(() => result.current.start());
    expect(result.current.remainingSeconds).toBe(8);
  });

  it("leaves no timer running after unmount", () => {
    const { result, unmount } = renderHook(() => useCountdown(10));
    act(() => result.current.start());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes by the clock, not by how many timers fired", () => {
    const { result } = renderHook(() => useCountdown(60));
    act(() => result.current.start());
    const visibility = stubVisibility("hidden");
    // A background tab whose timers were held back: 45s pass, no tick runs.
    vi.setSystemTime(Date.now() + 45_000);
    act(() => visibility.change("visible"));
    expect(result.current.remainingSeconds).toBe(15);
  });
});
