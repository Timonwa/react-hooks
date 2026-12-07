import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubVisibility } from "../_test-helpers.js";
import { useVisibilityChange } from "../index.js";

describe("useVisibilityChange", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("fires onHidden when the tab is hidden", () => {
    const visibility = stubVisibility("visible");
    const onVisible = vi.fn();
    const onHidden = vi.fn();
    renderHook(() => useVisibilityChange({ onVisible, onHidden }));

    act(() => visibility.change("hidden"));
    expect(onHidden).toHaveBeenCalledTimes(1);
    expect(onVisible).not.toHaveBeenCalled();
  });

  it("fires onVisible when the tab is shown again", () => {
    const visibility = stubVisibility("hidden");
    const onVisible = vi.fn();
    const onHidden = vi.fn();
    renderHook(() => useVisibilityChange({ onVisible, onHidden }));

    act(() => visibility.change("visible"));
    expect(onVisible).toHaveBeenCalledTimes(1);
    expect(onHidden).not.toHaveBeenCalled();
  });

  it("does nothing while disabled", () => {
    const visibility = stubVisibility("visible");
    const onVisible = vi.fn();
    const onHidden = vi.fn();
    renderHook(() => useVisibilityChange({ enabled: false, onVisible, onHidden }));

    act(() => visibility.change("hidden"));
    expect(onHidden).not.toHaveBeenCalled();
    expect(onVisible).not.toHaveBeenCalled();
  });

  it("removes its listener on unmount", () => {
    const visibility = stubVisibility("visible");
    const onHidden = vi.fn();
    const { unmount } = renderHook(() => useVisibilityChange({ onHidden }));
    unmount();

    act(() => visibility.change("hidden"));
    expect(onHidden).not.toHaveBeenCalled();
  });

  it("copes with only one callback supplied", () => {
    const visibility = stubVisibility("visible");
    const onVisible = vi.fn();
    renderHook(() => useVisibilityChange({ onVisible }));

    // Hidden fires with no onHidden — must not throw.
    expect(() => act(() => visibility.change("hidden"))).not.toThrow();
    act(() => visibility.change("visible"));
    expect(onVisible).toHaveBeenCalledTimes(1);
  });

  it("calls the latest callback after a rerender", () => {
    const visibility = stubVisibility("visible");
    const firstOnHidden = vi.fn();
    const secondOnHidden = vi.fn();
    const { rerender } = renderHook(({ onHidden }) => useVisibilityChange({ onHidden }), {
      initialProps: { onHidden: firstOnHidden },
    });
    rerender({ onHidden: secondOnHidden });

    act(() => visibility.change("hidden"));
    expect(firstOnHidden).not.toHaveBeenCalled();
    expect(secondOnHidden).toHaveBeenCalledTimes(1);
  });
});
