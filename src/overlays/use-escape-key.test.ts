import { cleanup, render, renderHook } from "@testing-library/react";
import { createElement, type ReactNode, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEscapeKey, useModalOverlay } from "../index.js";

function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, cancelable: true, ...init });
  document.dispatchEvent(event);
  return event;
}

describe("useEscapeKey", () => {
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    document.body.style.overflow = "";
  });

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
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("ignores Escape during IME composition", () => {
    const onEscape = vi.fn();
    renderHook(() => useEscapeKey({ onEscape }));
    press("Escape", { isComposing: true });
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("calls the latest callback after a rerender", () => {
    const firstOnEscape = vi.fn();
    const secondOnEscape = vi.fn();
    const { rerender } = renderHook(({ onEscape }) => useEscapeKey({ onEscape }), {
      initialProps: { onEscape: firstOnEscape },
    });
    rerender({ onEscape: secondOnEscape });
    press("Escape");
    expect(firstOnEscape).not.toHaveBeenCalled();
    expect(secondOnEscape).toHaveBeenCalledTimes(1);
  });

  it("removes its listener on unmount", () => {
    const onEscape = vi.fn();
    const { unmount } = renderHook(() => useEscapeKey({ onEscape }));
    unmount();
    press("Escape");
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("closes only the topmost layer, one press at a time", () => {
    const onOuterEscape = vi.fn();
    const onInnerEscape = vi.fn();
    const { rerender } = renderHook(
      ({ isInnerOpen }) => {
        useEscapeKey({ onEscape: onOuterEscape });
        useEscapeKey({ enabled: isInnerOpen, onEscape: onInnerEscape });
      },
      { initialProps: { isInnerOpen: true } },
    );
    press("Escape");
    expect(onInnerEscape).toHaveBeenCalledTimes(1);
    expect(onOuterEscape).not.toHaveBeenCalled();

    rerender({ isInnerOpen: false });
    press("Escape");
    expect(onOuterEscape).toHaveBeenCalledTimes(1);
  });

  it("closes a popover before the dialog it sits in", () => {
    const panel = document.createElement("div");
    document.body.append(panel);
    const closeDialog = vi.fn();
    const closePopover = vi.fn();
    renderHook(() => {
      useModalOverlay({
        open: true,
        onDismiss: closeDialog,
        panelRef: { current: panel },
      });
      useEscapeKey({ onEscape: closePopover });
    });
    press("Escape");
    expect(closePopover).toHaveBeenCalledTimes(1);
    expect(closeDialog).not.toHaveBeenCalled();
  });

  it("puts a popover above the dialog it sits in when both open in the same commit", () => {
    // React runs the child popover's effects before the parent dialog's.
    const closeDialog = vi.fn();
    const closePopover = vi.fn();
    function Popover() {
      useEscapeKey({ onEscape: closePopover });
      return null;
    }
    function Dialog({ children }: { children: ReactNode }) {
      const panelRef = useRef<HTMLDivElement>(null);
      useModalOverlay({ open: true, onDismiss: closeDialog, panelRef });
      return createElement("div", { ref: panelRef }, children);
    }
    render(createElement(Dialog, null, createElement(Popover)));

    press("Escape");
    expect(closePopover).toHaveBeenCalledTimes(1);
    expect(closeDialog).not.toHaveBeenCalled();
  });

  it("claims the press so nothing else acts on it", () => {
    renderHook(() => useEscapeKey({ onEscape: vi.fn() }));
    expect(press("Escape").defaultPrevented).toBe(true);
  });
});
