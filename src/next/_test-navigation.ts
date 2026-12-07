// A `next/navigation` stand-in for the src/next tests, never exported. It runs
// on jsdom's real history: push and replace change the URL and re-render every
// reader, give the entry a fresh state as the App Router does, and Back pops.
import { useMemo, useSyncExternalStore } from "react";
import { vi } from "vitest";

type NavigateOptions = { scroll?: boolean };

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

// The App Router writes its own keys into each new entry's state, dropping any others.
function createRouterHistoryState() {
  return { __NA: true };
}

export const router = {
  push: vi.fn((href: string, _options?: NavigateOptions) => {
    window.history.pushState(createRouterHistoryState(), "", href);
    notifyListeners();
  }),
  replace: vi.fn((href: string, _options?: NavigateOptions) => {
    window.history.replaceState(createRouterHistoryState(), "", href);
    notifyListeners();
  }),
  back: vi.fn(() => window.history.back()),
};

/** Puts the browser on `href` as if the page had loaded there, with nothing behind it on this page. */
export function setUrl(href: string) {
  window.history.replaceState(createRouterHistoryState(), "", href);
  notifyListeners();
}

/** Resolves once Back (or Forward) has landed. */
export function waitForPopstate(): Promise<void> {
  return new Promise((resolve) => {
    window.addEventListener("popstate", () => resolve(), { once: true });
  });
}

/** The href passed to the router's last `push` or `replace`. */
export function getLastHref(method: "push" | "replace"): string | undefined {
  return router[method].mock.lastCall?.[0];
}

export function getCurrentHref(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export const navigationMock = {
  useRouter: () => router,
  usePathname: () => useSyncExternalStore(subscribe, () => window.location.pathname),
  useSearchParams: () => {
    const search = useSyncExternalStore(subscribe, () => window.location.search);
    return useMemo(() => new URLSearchParams(search), [search]);
  },
};
