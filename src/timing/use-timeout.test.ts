import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTimeout } from "../index.js";

describe("useTimeout", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("runs the callback once after the delay", () => {
    const callback = vi.fn();
    renderHook(() => useTimeout(callback, 500));
    act(() => void vi.advanceTimersByTime(499));
    expect(callback).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(callback).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(5000));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("does nothing while the delay is null, and starts when it's set", () => {
    const callback = vi.fn();
    const { rerender } = renderHook(({ delayMs }) => useTimeout(callback, delayMs), {
      initialProps: { delayMs: null as number | null },
    });
    act(() => void vi.advanceTimersByTime(5000));
    expect(callback).not.toHaveBeenCalled();
    rerender({ delayMs: 300 });
    act(() => void vi.advanceTimersByTime(300));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("restarts the wait when the delay changes, and stops when it becomes null", () => {
    const callback = vi.fn();
    const { rerender } = renderHook(({ delayMs }) => useTimeout(callback, delayMs), {
      initialProps: { delayMs: 500 as number | null },
    });
    act(() => void vi.advanceTimersByTime(400));
    rerender({ delayMs: 1000 });
    act(() => void vi.advanceTimersByTime(999));
    expect(callback).not.toHaveBeenCalled();
    rerender({ delayMs: null });
    act(() => void vi.advanceTimersByTime(5000));
    expect(callback).not.toHaveBeenCalled();
  });

  it("runs a negative delay (a deadline already passed) straight away", () => {
    const callback = vi.fn();
    renderHook(() => useTimeout(callback, -200));
    act(() => void vi.advanceTimersByTime(0));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("waits out delays longer than the browser's timer limit", () => {
    const callback = vi.fn();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    renderHook(() => useTimeout(callback, thirtyDays));
    act(() => void vi.advanceTimersByTime(2_147_483_647));
    expect(callback).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(thirtyDays - 2_147_483_647));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("calls the latest callback without restarting the wait", () => {
    const firstCallback = vi.fn();
    const secondCallback = vi.fn();
    const { rerender } = renderHook(({ callback }) => useTimeout(callback, 500), {
      initialProps: { callback: firstCallback },
    });
    act(() => void vi.advanceTimersByTime(300));
    rerender({ callback: secondCallback });
    act(() => void vi.advanceTimersByTime(200));
    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).toHaveBeenCalledTimes(1);
  });

  it("stops a pending timer on cancel()", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useTimeout(callback, 500));
    act(() => result.current());
    act(() => void vi.advanceTimersByTime(1000));
    expect(callback).not.toHaveBeenCalled();
  });

  it("stops a pending timer on unmount", () => {
    const callback = vi.fn();
    const { unmount } = renderHook(() => useTimeout(callback, 500));
    unmount();
    act(() => void vi.advanceTimersByTime(1000));
    expect(callback).not.toHaveBeenCalled();
  });
});
