import { act, cleanup, render, renderHook } from "@testing-library/react";
import { type ReactElement, type ReactNode, useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchStorageEvent, mockMatchMedia, stubStorage } from "../_test-helpers.js";
import { ThemeProvider, ThemeScript, useTheme } from "../index.js";

function resetDocumentTheme() {
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
}

describe("ThemeProvider / useTheme", () => {
  let storage: Storage;
  beforeEach(() => {
    storage = stubStorage();
    resetDocumentTheme();
    mockMatchMedia(false);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    resetDocumentTheme();
  });

  // The values each commit hands to consumers, first render included.
  function renderCommittedThemes(
    wrapper: (props: { children: ReactNode }) => ReactElement,
  ) {
    const committed: string[] = [];
    renderHook(
      () => {
        const { theme, resolvedTheme } = useTheme();
        useLayoutEffect(() => {
          committed.push(`${theme}/${resolvedTheme}`);
        });
      },
      { wrapper },
    );
    return committed;
  }

  it("resolves the stored choice, toggles the dark class, and persists changes", () => {
    storage.setItem("theme", "dark");
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => result.current.setTheme("light"));
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(storage.getItem("theme")).toBe("light");
  });

  it("honors a custom storageKey", () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemeProvider storageKey="colour-mode">{children}</ThemeProvider>
      ),
    });
    act(() => result.current.setTheme("dark"));
    expect(storage.getItem("colour-mode")).toBe("dark");
  });

  it('writes a data-theme attribute when attribute="data-theme"', () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemeProvider attribute="data-theme">{children}</ThemeProvider>
      ),
    });
    act(() => result.current.setTheme("dark"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("useTheme outside the provider throws the guidance error", () => {
    expect(() => renderHook(() => useTheme())).toThrow(/inside <ThemeProvider>/);
  });

  it('"system" follows OS preference changes live', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");

    act(() => media.setMatches(true));
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => media.setMatches(false));
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it('setTheme("system") re-resolves from the OS and persists the choice', () => {
    mockMatchMedia(true); // OS prefers dark
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    act(() => result.current.setTheme("light"));
    expect(result.current.resolvedTheme).toBe("light");

    act(() => result.current.setTheme("system"));
    expect(result.current.theme).toBe("system");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(storage.getItem("theme")).toBe("system");
  });

  it("ignores an unrecognized stored value and falls back to system", () => {
    storage.setItem("theme", "purple");
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
  });

  it("uses defaultTheme when no choice is stored", () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemeProvider defaultTheme="dark">{children}</ThemeProvider>
      ),
    });
    expect(result.current.theme).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("resolves defaultTheme from the first render, before any effect runs", () => {
    const committed = renderCommittedThemes(({ children }) => (
      <ThemeProvider defaultTheme="dark">{children}</ThemeProvider>
    ));
    expect(committed[0]).toBe("dark/dark");
  });

  it("reads the stored choice on the first client render, with no default first", () => {
    storage.setItem("theme", "dark");
    const committed = renderCommittedThemes(ThemeProvider);
    expect(committed).toEqual(["dark/dark"]);
  });

  it("stops watching the OS preference on unmount", () => {
    const media = mockMatchMedia(false);
    const { unmount } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(media.listeners.size).toBeGreaterThan(0);
    unmount();
    expect(media.listeners.size).toBe(0);
  });

  it("still applies the choice when persistence throws (best-effort storage)", () => {
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(() => act(() => result.current.setTheme("dark"))).not.toThrow();
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("falls back to system without throwing when storage reads throw", () => {
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new Error("storage disabled");
    });
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
  });

  it("sets color-scheme on <html> so native controls match", () => {
    storage.setItem("theme", "dark");
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(document.documentElement.style.colorScheme).toBe("dark");
    act(() => result.current.setTheme("light"));
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("applies a choice made in another tab", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    storage.setItem("theme", "dark");
    act(() => dispatchStorageEvent("theme", storage));
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("keeps two providers on the same key in step within one tab", () => {
    const writer = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    const reader = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    act(() => writer.result.current.setTheme("dark"));
    expect(reader.result.current.theme).toBe("dark");
  });

  it("keeps the same context value across provider re-renders", () => {
    const { result, rerender } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    const firstValue = result.current;
    rerender();
    expect(result.current).toBe(firstValue);
  });
});

describe("ThemeScript", () => {
  let storage: Storage;
  beforeEach(() => {
    storage = stubStorage();
    resetDocumentTheme();
    mockMatchMedia(false);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    resetDocumentTheme();
  });

  // jsdom never executes innerHTML-injected scripts, so run the serialized
  // IIFE by hand — exactly what the browser does before hydration.
  function runThemeScript(element: ReactElement) {
    const { container } = render(element);
    const script = container.querySelector("script");
    expect(script?.textContent).toBeTruthy();
    new Function(script?.textContent ?? "")();
  }

  it("applies a stored choice under the configured storageKey before hydration", () => {
    storage.setItem("colour-mode", "dark");
    runThemeScript(<ThemeScript storageKey="colour-mode" />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("uses defaultTheme when no choice is stored", () => {
    runThemeScript(<ThemeScript defaultTheme="dark" />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it('resolves the default "system" from the OS preference', () => {
    mockMatchMedia(true); // OS prefers dark
    runThemeScript(<ThemeScript />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it('writes a data-theme attribute when attribute="data-theme"', () => {
    storage.setItem("theme", "dark");
    runThemeScript(<ThemeScript attribute="data-theme" />);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("falls back to defaultTheme without throwing when storage reads throw", () => {
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new Error("storage disabled");
    });
    expect(() => runThemeScript(<ThemeScript defaultTheme="dark" />)).not.toThrow();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("sets color-scheme before hydration", () => {
    storage.setItem("theme", "dark");
    runThemeScript(<ThemeScript />);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("can't be closed early by a storageKey containing </script>", () => {
    const storageKey = "</script><script>window.injected=true</script>";
    storage.setItem(storageKey, "dark");
    const { container } = render(<ThemeScript storageKey={storageKey} />);
    const scripts = container.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.textContent).not.toContain("</script");

    new Function(scripts[0]?.textContent ?? "")();
    // Still the same key once parsed, so the stored choice applies.
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("passes the CSP nonce to the inline script", () => {
    const { container } = render(<ThemeScript nonce="abc123" />);
    expect(container.querySelector("script")?.getAttribute("nonce")).toBe("abc123");
  });
});
