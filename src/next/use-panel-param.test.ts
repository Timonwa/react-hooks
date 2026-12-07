import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentHref, router, setUrl, waitForPopstate } from "./_test-navigation.js";
import { usePanelParam } from "./index.js";

vi.mock(
  "next/navigation",
  async () => (await import("./_test-navigation.js")).navigationMock,
);

async function goBackWith(close: () => void) {
  await act(async () => {
    const popped = waitForPopstate();
    close();
    await popped;
  });
}

function renderPanel(key = "album") {
  return renderHook(() => usePanelParam(key));
}

describe("usePanelParam", () => {
  beforeEach(() => {
    setUrl("/albums");
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it("reads the open value from the URL", () => {
    setUrl("/albums?album=alb_1");
    expect(renderPanel().result.current).toMatchObject({ value: "alb_1", isOpen: true });
  });

  it("is closed without the param", () => {
    expect(renderPanel().result.current).toMatchObject({ value: null, isOpen: false });
  });

  it("builds an href that keeps the other params", () => {
    setUrl("/albums?status=live&page=2");
    const { result } = renderPanel();
    expect(result.current.getHref("alb_2")).toBe(
      "/albums?status=live&page=2&album=alb_2",
    );
  });

  it("writes 1 for a panel opened without a value", () => {
    const { result } = renderPanel("import");
    act(() => result.current.open());
    expect(router.push).toHaveBeenCalledWith("/albums?import=1", { scroll: false });
  });

  it("pushes on open, and close goes back to the list", async () => {
    setUrl("/albums?status=live");
    const { result } = renderPanel();
    act(() => result.current.open("alb_1"));
    expect(router.push).toHaveBeenCalledWith("/albums?status=live&album=alb_1", {
      scroll: false,
    });
    expect(result.current.isOpen).toBe(true);

    await goBackWith(result.current.close);
    expect(router.replace).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums?status=live");
    expect(result.current.isOpen).toBe(false);
  });

  it("goes back on close after a link to getHref opened it", async () => {
    const { result } = renderPanel();
    // What a <Link href={getHref(…)}> does on click.
    act(() => router.push(result.current.getHref("alb_1")));
    await goBackWith(result.current.close);
    expect(router.replace).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums");
  });

  it("goes back when another instance opened the panel", async () => {
    const { result: rowLink } = renderPanel();
    const { result: drawer } = renderPanel();
    act(() => rowLink.current.open("alb_1"));
    await goBackWith(drawer.current.close);
    expect(router.replace).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums");
  });

  it("goes back from a remounted instance, which reads the entry's mark", async () => {
    const first = renderPanel();
    act(() => first.result.current.open("alb_1"));
    first.unmount();
    const { result } = renderPanel();
    await goBackWith(result.current.close);
    expect(router.replace).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums");
  });

  it("still goes back after the router rewrites the entry's state", async () => {
    const { result } = renderPanel();
    act(() => result.current.open("alb_1"));
    // A refresh or a Server Action rewrites history.state without moving the URL.
    window.history.replaceState({ __NA: true }, "");
    await goBackWith(result.current.close);
    expect(getCurrentHref()).toBe("/albums");
  });

  it("replaces on close when the panel was deep-linked", () => {
    setUrl("/albums?status=live&album=alb_1");
    const { result } = renderPanel();
    act(() => result.current.close());
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/albums?status=live", { scroll: false });
    expect(result.current.isOpen).toBe(false);
  });

  it("does nothing on close when already closed", () => {
    const { result } = renderPanel();
    act(() => result.current.close());
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("replaces when switching what's open, and close still goes back to the list", async () => {
    const { result } = renderPanel();
    act(() => result.current.open("alb_1"));
    const historyLength = window.history.length;
    act(() => result.current.open("alb_2"));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith("/albums?album=alb_2", { scroll: false });
    expect(window.history.length).toBe(historyLength);

    await goBackWith(result.current.close);
    expect(getCurrentHref()).toBe("/albums");
  });

  it("replaces on close after a link pushed another row, rather than reopening the first", () => {
    const { result } = renderPanel();
    act(() => result.current.open("alb_1"));
    act(() => router.push(result.current.getHref("alb_2")));
    act(() => result.current.close());
    expect(router.back).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums");
  });

  it("keeps a filter pushed while open, replacing on close instead of undoing it", () => {
    setUrl("/albums?status=live");
    const { result } = renderPanel();
    act(() => result.current.open("alb_1"));
    act(() => router.push("/albums?status=draft&album=alb_1"));
    act(() => result.current.close());
    expect(router.back).not.toHaveBeenCalled();
    expect(getCurrentHref()).toBe("/albums?status=draft");
  });
});
