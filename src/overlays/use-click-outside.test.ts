import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useClickOutside } from "../index.js";

describe("useClickOutside", () => {
  let inside: HTMLDivElement;
  let outside: HTMLDivElement;

  beforeEach(() => {
    inside = document.createElement("div");
    outside = document.createElement("div");
    document.body.append(inside, outside);
  });
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
  });

  const pressOn = (element: HTMLElement) =>
    element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  const focusOn = (element: HTMLElement) =>
    element.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

  it("fires only when the press is outside every ref", () => {
    const onInteractOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: [{ current: inside }], onInteractOutside }));

    act(() => void pressOn(inside));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void pressOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const onInteractOutside = vi.fn();
    renderHook(() =>
      useClickOutside({ refs: { current: inside }, enabled: false, onInteractOutside }),
    );
    act(() => void pressOn(outside));
    expect(onInteractOutside).not.toHaveBeenCalled();
  });

  it("holds fire when the press lands in any of several refs", () => {
    // The menu-plus-trigger case: a press on either element must not dismiss.
    const trigger = document.createElement("button");
    document.body.append(trigger);
    const onInteractOutside = vi.fn();
    renderHook(() =>
      useClickOutside({
        refs: [{ current: inside }, { current: trigger }],
        onInteractOutside,
      }),
    );

    act(() => void pressOn(inside));
    act(() => void pressOn(trigger));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void pressOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("accepts a record of refs", () => {
    const onInteractOutside = vi.fn();
    renderHook(() =>
      useClickOutside({ refs: { menu: { current: inside } }, onInteractOutside }),
    );

    act(() => void pressOn(inside));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void pressOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("treats a record with a key named current as a record, not a single ref", () => {
    const onInteractOutside = vi.fn();
    renderHook(() =>
      useClickOutside({ refs: { current: { current: inside } }, onInteractOutside }),
    );

    act(() => void pressOn(inside));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void pressOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("accepts a single ref and fires only for presses outside it", () => {
    const onInteractOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: { current: inside }, onInteractOutside }));

    act(() => void pressOn(inside));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void pressOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("removes its listener on unmount", () => {
    const onInteractOutside = vi.fn();
    const { unmount } = renderHook(() =>
      useClickOutside({ refs: { current: inside }, onInteractOutside }),
    );
    unmount();
    act(() => void pressOn(outside));
    expect(onInteractOutside).not.toHaveBeenCalled();
  });

  it("dismisses when focus moves outside, not when it moves inside", () => {
    const onInteractOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: { current: inside }, onInteractOutside }));
    act(() => void focusOn(inside));
    expect(onInteractOutside).not.toHaveBeenCalled();
    act(() => void focusOn(outside));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
  });

  it("ignores focus with shouldDismissOnFocusOutside: false", () => {
    const onInteractOutside = vi.fn();
    renderHook(() =>
      useClickOutside({
        refs: { current: inside },
        shouldDismissOnFocusOutside: false,
        onInteractOutside,
      }),
    );
    act(() => void focusOn(outside));
    expect(onInteractOutside).not.toHaveBeenCalled();
  });

  it("does nothing while no ref is attached", () => {
    const onInteractOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: [{ current: null }], onInteractOutside }));
    act(() => void pressOn(outside));
    expect(onInteractOutside).not.toHaveBeenCalled();
  });

  it("calls the latest callback after a rerender", () => {
    const firstCallback = vi.fn();
    const secondCallback = vi.fn();
    const { rerender } = renderHook(
      ({ onInteractOutside }) =>
        useClickOutside({ refs: [{ current: inside }], onInteractOutside }),
      { initialProps: { onInteractOutside: firstCallback } },
    );
    rerender({ onInteractOutside: secondCallback });
    act(() => void pressOn(outside));
    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).toHaveBeenCalledTimes(1);
  });
});
