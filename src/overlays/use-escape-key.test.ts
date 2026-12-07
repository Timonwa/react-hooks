import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEscapeKey, useOverlayDismiss } from "../index.js";

function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, cancelable: true, ...init });
  document.dispatchEvent(event);
  return event;
}

describe("useEscapeKey", () => {
  afterEach(cleanup);

  it("fires on Escape and nothing else", () => {
    const onEscape = vi.fn();
    renderHook(() => useEscapeKey({ onEscape }));
    press("Enter");
    expect(onEscape).not.toHaveBeenCalled();
    press("Escape");
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const onEscape = vi.fn();
    renderHook(() => useEscapeKey({ enabled: false, onEscape }));
    press("Escape");
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("leaves an Escape that something else already handled", () => {
    const onEscape = vi.fn();
    renderHook(() => useEscapeKey({ onEscape }));
    const combobox = document.createElement("input");
    document.body.append(combobox);
    combobox.addEventListener("keydown", (event) => event.preventDefault());
    combobox.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    combobox.remove();
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("ignores Escape during IME composition", () => {
    const onEscape = vi.fn();
    renderHook(() => useEscapeKey({ onEscape }));
    press("Escape", { isComposing: true });
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("calls the latest callback without re-subscribing", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onEscape }) => useEscapeKey({ onEscape }), {
      initialProps: { onEscape: first },
    });
    rerender({ onEscape: second });
    press("Escape");
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("removes its listener on unmount", () => {
    const onEscape = vi.fn();
    const { unmount } = renderHook(() => useEscapeKey({ onEscape }));
    unmount();
    press("Escape");
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("closes only the topmost layer, one press at a time", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    const { rerender } = renderHook(
      ({ innerOpen }) => {
        useEscapeKey({ onEscape: outer });
        useEscapeKey({ enabled: innerOpen, onEscape: inner });
      },
      { initialProps: { innerOpen: true } },
    );
    press("Escape");
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();

    rerender({ innerOpen: false });
    press("Escape");
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it("closes a popover before the dialog it sits in", () => {
    const panel = document.createElement("div");
    document.body.append(panel);
    const closeDialog = vi.fn();
    const closePopover = vi.fn();
    renderHook(() => {
      useOverlayDismiss({
        open: true,
        onDismiss: closeDialog,
        panelRef: { current: panel },
      });
      useEscapeKey({ onEscape: closePopover });
    });
    press("Escape");
    expect(closePopover).toHaveBeenCalledTimes(1);
    expect(closeDialog).not.toHaveBeenCalled();
    panel.remove();
  });

  it("claims the press so nothing else acts on it", () => {
    renderHook(() => useEscapeKey({ onEscape: vi.fn() }));
    expect(press("Escape").defaultPrevented).toBe(true);
  });
});
