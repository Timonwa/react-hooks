import { act, cleanup, render, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { PageTitleProvider, usePageTitle } from "../index.js";

describe("usePageTitle", () => {
  afterEach(cleanup);

  it("registers the page's title and follows changes", () => {
    const { result, rerender } = renderHook(({ title }) => usePageTitle(title), {
      initialProps: { title: "Events" },
      wrapper: PageTitleProvider,
    });
    expect(result.current.title).toBe("Events");
    rerender({ title: "Albums" });
    expect(result.current.title).toBe("Albums");
  });

  it("throws the guidance error outside the provider", () => {
    expect(() => renderHook(() => usePageTitle())).toThrow(/PageTitleProvider/);
  });

  it("clears the title when the page stops registering one", () => {
    const { result, rerender } = renderHook(({ title }) => usePageTitle(title), {
      initialProps: { title: "Events" as string | undefined },
      wrapper: PageTitleProvider,
    });
    expect(result.current.title).toBe("Events");
    rerender({ title: undefined });
    expect(result.current.title).toBe(null);
  });

  it("clears the title when the page that registered it unmounts", () => {
    function Page() {
      usePageTitle("Events");
      return null;
    }
    function Header() {
      const { title } = usePageTitle();
      return createElement("h1", null, title ?? "");
    }
    // The header reads the title; the page mounts beside it and then leaves.
    const renderLayout = (isPageShown: boolean) =>
      createElement(
        PageTitleProvider,
        null,
        createElement(Header),
        isPageShown ? createElement(Page) : null,
      );
    const { container, rerender } = render(renderLayout(true));
    expect(container.querySelector("h1")?.textContent).toBe("Events");
    rerender(renderLayout(false));
    expect(container.querySelector("h1")?.textContent).toBe("");
  });

  it("starts at null for readers and follows setTitle directly", () => {
    const { result } = renderHook(() => usePageTitle(), { wrapper: PageTitleProvider });
    expect(result.current.title).toBe(null);
    act(() => result.current.setTitle("Albums"));
    expect(result.current.title).toBe("Albums");
  });

  it("keeps the same context value across provider re-renders", () => {
    const { result, rerender } = renderHook(() => usePageTitle(), {
      wrapper: PageTitleProvider,
    });
    const firstValue = result.current;
    rerender();
    expect(result.current).toBe(firstValue);
  });
});
