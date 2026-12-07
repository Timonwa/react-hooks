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
    inside.remove();
    outside.remove();
  });

  const press = (el: HTMLElement) =>
    el.dispatchEvent(new Event("pointerdown", { bubbles: true }));

  it("fires only when the press is outside every ref", () => {
    const onClickOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: [{ current: inside }], onClickOutside }));

    act(() => void press(inside));
    expect(onClickOutside).not.toHaveBeenCalled();
    act(() => void press(outside));
    expect(onClickOutside).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const onClickOutside = vi.fn();
    renderHook(() =>
      useClickOutside({ refs: { current: inside }, enabled: false, onClickOutside }),
    );
    act(() => void press(outside));
    expect(onClickOutside).not.toHaveBeenCalled();
  });

  it("holds fire when the press lands in any of several refs", () => {
    // The menu-plus-trigger case: a press on either element must not dismiss.
    const trigger = document.createElement("button");
    document.body.append(trigger);
    const onClickOutside = vi.fn();
    renderHook(() =>
      useClickOutside({
        refs: [{ current: inside }, { current: trigger }],
        onClickOutside,
      }),
    );

    act(() => void press(inside));
    act(() => void press(trigger));
    expect(onClickOutside).not.toHaveBeenCalled();
    act(() => void press(outside));
    expect(onClickOutside).toHaveBeenCalledTimes(1);
    trigger.remove();
  });

  it("accepts a record of refs", () => {
    const onClickOutside = vi.fn();
    renderHook(() =>
      useClickOutside({ refs: { menu: { current: inside } }, onClickOutside }),
    );

    act(() => void press(inside));
    expect(onClickOutside).not.toHaveBeenCalled();
    act(() => void press(outside));
    expect(onClickOutside).toHaveBeenCalledTimes(1);
  });

  it("accepts a single ref and fires only for presses outside it", () => {
    const onClickOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: { current: inside }, onClickOutside }));

    act(() => void press(inside));
    expect(onClickOutside).not.toHaveBeenCalled();
    act(() => void press(outside));
    expect(onClickOutside).toHaveBeenCalledTimes(1);
  });

  it("removes its listener on unmount", () => {
    const onClickOutside = vi.fn();
    const { unmount } = renderHook(() =>
      useClickOutside({ refs: { current: inside }, onClickOutside }),
    );
    unmount();
    act(() => void press(outside));
    expect(onClickOutside).not.toHaveBeenCalled();
  });

  const focus = (el: HTMLElement) =>
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

  it("dismisses when focus moves outside, not when it moves inside", () => {
    const onClickOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: { current: inside }, onClickOutside }));
    act(() => void focus(inside));
    expect(onClickOutside).not.toHaveBeenCalled();
    act(() => void focus(outside));
    expect(onClickOutside).toHaveBeenCalledTimes(1);
  });

  it("ignores focus with dismissOnFocusOutside: false", () => {
    const onClickOutside = vi.fn();
    renderHook(() =>
      useClickOutside({
        refs: { current: inside },
        dismissOnFocusOutside: false,
        onClickOutside,
      }),
    );
    act(() => void focus(outside));
    expect(onClickOutside).not.toHaveBeenCalled();
  });

  it("does nothing while no ref is attached", () => {
    const onClickOutside = vi.fn();
    renderHook(() => useClickOutside({ refs: [{ current: null }], onClickOutside }));
    act(() => void press(outside));
    expect(onClickOutside).not.toHaveBeenCalled();
  });

  it("calls the latest callback after a rerender", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ onClickOutside }) =>
        useClickOutside({ refs: [{ current: inside }], onClickOutside }),
      { initialProps: { onClickOutside: first } },
    );
    rerender({ onClickOutside: second });
    act(() => void press(outside));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
