import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useReturnFocus } from "../index.js";

// The hook restores focus in a microtask after the close commits.
const flushMicrotasks = () => act(async () => {});

describe("useReturnFocus", () => {
  let trigger: HTMLButtonElement;
  let popup: HTMLDivElement;
  let item: HTMLButtonElement;
  let elsewhere: HTMLInputElement;

  beforeEach(() => {
    trigger = document.createElement("button");
    popup = document.createElement("div");
    item = document.createElement("button");
    elsewhere = document.createElement("input");
    popup.append(item);
    document.body.append(trigger, popup, elsewhere);
    trigger.focus();
  });
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
  });

  function renderOpen(options?: Parameters<typeof useReturnFocus>[1]) {
    return renderHook(({ open }) => useReturnFocus(open, options), {
      initialProps: { open: true },
    });
  }

  it("returns focus to the trigger when the popup closes and takes focus with it", async () => {
    const { rerender } = renderOpen({ containerRef: { current: popup } });
    item.focus();
    popup.remove(); // the popup unmounts, so focus falls to the body
    rerender({ open: false });
    await flushMicrotasks();
    expect(document.activeElement).toBe(trigger);
  });

  it("returns focus when it's still inside the closed popup", async () => {
    const { rerender } = renderOpen({ containerRef: { current: popup } });
    item.focus();
    rerender({ open: false });
    await flushMicrotasks();
    expect(document.activeElement).toBe(trigger);
  });

  it("leaves focus alone when the user moved it somewhere else", async () => {
    const { rerender } = renderOpen({ containerRef: { current: popup } });
    elsewhere.focus();
    rerender({ open: false });
    await flushMicrotasks();
    expect(document.activeElement).toBe(elsewhere);
  });

  it("does nothing when the trigger is gone", async () => {
    const { rerender } = renderOpen();
    trigger.remove();
    item.focus();
    popup.remove();
    rerender({ open: false });
    await flushMicrotasks();
    expect(document.activeElement).toBe(document.body);
  });

  it("does nothing while disabled", async () => {
    const { rerender } = renderOpen({ enabled: false });
    item.focus();
    popup.remove();
    rerender({ open: false });
    await flushMicrotasks();
    expect(document.activeElement).toBe(document.body);
  });

  it("never moves focus while the popup stays closed", async () => {
    elsewhere.focus();
    renderHook(() => useReturnFocus(false));
    await flushMicrotasks();
    expect(document.activeElement).toBe(elsewhere);
  });
});
