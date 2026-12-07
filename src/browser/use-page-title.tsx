"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type UsePageTitleResult = {
  title: string | null;
  setTitle: (title: string | null) => void;
};

export type PageTitleProviderProps = {
  children: ReactNode;
};

const PageTitleContext = createContext<UsePageTitleResult | null>(null);

/** Holds the current page's title for `usePageTitle`. Wrap the layout once. */
export function PageTitleProvider({ children }: PageTitleProviderProps) {
  const [title, setTitle] = useState<string | null>(null);
  // Memoized, so consumers re-render when the title changes, not on every provider render.
  const value = useMemo(() => ({ title, setTitle }), [title]);
  return <PageTitleContext.Provider value={value}>{children}</PageTitleContext.Provider>;
}

/**
 * A title shown in the app's shell: the page declares it, and a shared header
 * displays it. This is the heading in your layout, not the document `<title>`.
 * Wrap the layout once with `<PageTitleProvider>`; pages call
 * `usePageTitle("…")` to register the title for as long as they're mounted,
 * and the header reads `title` through the same hook. It clears on unmount, so
 * navigating away resets it. Throws outside a `<PageTitleProvider>`.
 *
 * @param title - The title to register, or omit it to only read the current one
 * @returns `{ title, setTitle }`
 *
 * @example
 * // In the layout (once):
 * <PageTitleProvider>{children}</PageTitleProvider>
 *
 * @example
 * // In a page:
 * usePageTitle("Events");
 *
 * @example
 * // In the header:
 * const { title } = usePageTitle();
 */
export function usePageTitle(title?: string): UsePageTitleResult {
  const context = useContext(PageTitleContext);
  if (!context) throw new Error("usePageTitle must be used within a <PageTitleProvider>");

  const { setTitle } = context;
  useEffect(() => {
    if (title === undefined) return;
    setTitle(title);
    return () => setTitle(null);
  }, [title, setTitle]);

  return context;
}
