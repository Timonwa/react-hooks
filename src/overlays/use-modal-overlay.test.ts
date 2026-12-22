import { act, cleanup, render, renderHook } from "@testing-library/react";
import { createElement, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useModalOverlay } from "../index.js";

describe("useModalOverlay", () => {
  let panel: HTMLDivElement;
  let firstButton: HTMLButtonElement;
  let lastButton: HTMLButtonElement;
  let opener: HTMLButtonElement;

  beforeEach(() => {
    opener = document.createElement("button");
    panel = document.createElement("div");
    firstButton = document.createElement("button");
    lastButton = document.createElement("button");
    lastButton.setAttribute("data-autofocus", "");
    panel.append(firstButton, lastButton);
    document.body.append(opener, panel);
    opener.focus();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.body.replaceChildren();
    document.body.style.overflow = "";
  });

  const pressKey = (init: KeyboardEventInit) =>
    document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, ...init }));

  function renderOpenOverlay(onDismiss: () => void = () => {}) {
    return renderHook(() =>
      useModalOverlay({ open: true, onDismiss, panelRef: { current: panel } }),
    );
  }

  it("locks scroll, focuses the [data-autofocus] target, and restores both on close", () => {
    const { rerender } = renderHook(
      ({ open }) =>
        useModalOverlay({ open, onDismiss: () => {}, panelRef: { current: panel } }),
      { initialProps: { open: true } },
    );
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(lastButton); // [data-autofocus] beats DOM order

    rerender({ open: false });
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("dismisses on Escape", () => {
    const onDismiss = vi.fn();
    renderOpenOverlay(onDismiss);
    act(() => void pressKey({ key: "Escape" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("wraps Tab from the last tabbable to the first", () => {
    renderOpenOverlay();
    lastButton.focus();
    act(() => void pressKey({ key: "Tab" }));
    expect(document.activeElement).toBe(firstButton);
  });

  it("wraps Shift+Tab from the first tabbable to the last", () => {
    renderOpenOverlay();
    firstButton.focus();
    act(() => void pressKey({ key: "Tab", shiftKey: true }));
    expect(document.activeElement).toBe(lastButton);
  });

  it("pulls focus back in when it escaped the panel", () => {
    renderOpenOverlay();
    opener.focus();
    act(() => void pressKey({ key: "Tab" }));
    expect(document.activeElement).toBe(firstButton);
  });

  it("makes the page behind inert while open, and restores it on close", () => {
    const { rerender } = renderHook(
      ({ open }) =>
        useModalOverlay({ open, onDismiss: () => {}, panelRef: { current: panel } }),
      { initialProps: { open: true } },
    );
    expect(opener.hasAttribute("inert")).toBe(true);
    expect(panel.hasAttribute("inert")).toBe(false);

    rerender({ open: false });
    expect(opener.hasAttribute("inert")).toBe(false);
  });

  it("leaves an element that was already inert inert after closing", () => {
    const alreadyInert = document.createElement("div");
    alreadyInert.setAttribute("inert", "");
    document.body.append(alreadyInert);
    const { unmount } = renderOpenOverlay();
    unmount();
    expect(alreadyInert.hasAttribute("inert")).toBe(true);
  });

  it("keeps the outer page inert until the last of two stacked dialogs closes", () => {
    const innerPanel = document.createElement("div");
    innerPanel.append(document.createElement("button"));
    document.body.append(innerPanel);
    const { rerender } = renderHook(
      ({ isInnerOpen }) => {
        useModalOverlay({
          open: true,
          onDismiss: () => {},
          panelRef: { current: panel },
        });
        useModalOverlay({
          open: isInnerOpen,
          onDismiss: () => {},
          panelRef: { current: innerPanel },
        });
      },
      { initialProps: { isInnerOpen: true } },
    );
    expect(innerPanel.hasAttribute("inert")).toBe(false);
    expect(panel.hasAttribute("inert")).toBe(true);

    rerender({ isInnerOpen: false });
    expect(opener.hasAttribute("inert")).toBe(true);
    expect(panel.hasAttribute("inert")).toBe(false);
  });

  it("skips hidden and closed-<details> elements when wrapping Tab", () => {
    const hiddenButton = document.createElement("button");
    hiddenButton.hidden = true;
    const undisplayedButton = document.createElement("button");
    undisplayedButton.style.display = "none";
    const hiddenInput = document.createElement("input");
    hiddenInput.type = "hidden";
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const collapsedButton = document.createElement("button");
    details.append(summary, collapsedButton);
    panel.append(hiddenButton, undisplayedButton, hiddenInput, details);
    renderOpenOverlay();

    summary.focus();
    act(() => void pressKey({ key: "Tab" }));
    // The summary is the last tabbable: everything after it is out of reach.
    expect(document.activeElement).toBe(firstButton);
  });

  it("returns focus to the opener when a field inside took focus through autoFocus", () => {
    function Dialog({ open }: { open: boolean }) {
      const panelRef = useRef<HTMLDivElement>(null);
      useModalOverlay({ open, onDismiss: () => {}, panelRef });
      return open
        ? createElement(
            "div",
            { ref: panelRef },
            createElement("input", { autoFocus: true }),
          )
        : null;
    }
    const { rerender, container } = render(createElement(Dialog, { open: false }));
    opener.focus();

    rerender(createElement(Dialog, { open: true }));
    expect(document.activeElement).toBe(container.querySelector("input"));

    rerender(createElement(Dialog, { open: false }));
    expect(document.activeElement).toBe(opener);
  });

  it("does nothing while closed", () => {
    const onDismiss = vi.fn();
    renderHook(() =>
      useModalOverlay({ open: false, onDismiss, panelRef: { current: panel } }),
    );
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
    expect(opener.hasAttribute("inert")).toBe(false);

    act(() => void pressKey({ key: "Escape" }));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("doesn't return focus to an opener removed while the overlay was open", () => {
    const focus = vi.spyOn(opener, "focus");
    const { unmount } = renderOpenOverlay();
    opener.remove();
    unmount();
    expect(focus).not.toHaveBeenCalled();
  });

  it("falls back to the first tabbable without a [data-autofocus] target", () => {
    lastButton.removeAttribute("data-autofocus");
    renderOpenOverlay();
    expect(document.activeElement).toBe(firstButton);
  });

  it("cleans up fully on unmount: listener, scroll lock, inert and focus", () => {
    const onDismiss = vi.fn();
    const { unmount } = renderOpenOverlay(onDismiss);
    unmount();
    expect(document.body.style.overflow).toBe("");
    expect(opener.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(opener);

    act(() => void pressKey({ key: "Escape" }));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("focuses the panel itself and holds Tab there when it has no tabbables", () => {
    const emptyPanel = document.createElement("div");
    // Dialog panels take tabindex="-1" so they can receive fallback focus.
    emptyPanel.setAttribute("tabindex", "-1");
    document.body.append(emptyPanel);
    renderHook(() =>
      useModalOverlay({
        open: true,
        onDismiss: () => {},
        panelRef: { current: emptyPanel },
      }),
    );
    expect(document.activeElement).toBe(emptyPanel);

    act(() => void pressKey({ key: "Tab" }));
    expect(document.activeElement).toBe(emptyPanel);
  });

  it("tolerates an unattached panelRef: no throw, Escape still dismisses", () => {
    const onDismiss = vi.fn();
    expect(() =>
      renderHook(() =>
        useModalOverlay({ open: true, onDismiss, panelRef: { current: null } }),
      ),
    ).not.toThrow();

    act(() => void pressKey({ key: "Tab" })); // the trap is a no-op without a panel
    act(() => void pressKey({ key: "Escape" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("uses the latest onDismiss without re-running the open effect", () => {
    const firstOnDismiss = vi.fn();
    const secondOnDismiss = vi.fn();
    // Stable panelRef so only the handler identity changes across renders.
    const panelRef = { current: panel };
    const { rerender } = renderHook(
      ({ onDismiss }) => useModalOverlay({ open: true, onDismiss, panelRef }),
      { initialProps: { onDismiss: firstOnDismiss } },
    );
    rerender({ onDismiss: secondOnDismiss });

    act(() => void pressKey({ key: "Escape" }));
    expect(secondOnDismiss).toHaveBeenCalledTimes(1);
    expect(firstOnDismiss).not.toHaveBeenCalled();
  });

  it("traps Tab only in the topmost of two stacked dialogs", () => {
    const innerPanel = document.createElement("div");
    const innerButton = document.createElement("button");
    innerPanel.append(innerButton);
    document.body.append(innerPanel);
    renderHook(() => {
      useModalOverlay({ open: true, onDismiss: () => {}, panelRef: { current: panel } });
      useModalOverlay({
        open: true,
        onDismiss: () => {},
        panelRef: { current: innerPanel },
      });
    });
    expect(document.activeElement).toBe(innerButton);

    act(() => void pressKey({ key: "Tab" }));
    // The outer dialog's trap would have pulled focus back into its own panel.
    expect(innerPanel.contains(document.activeElement)).toBe(true);
  });
});
