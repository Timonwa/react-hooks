import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
// @ts-expect-error — @types/react-dom isn't a dependency; typed locally below.
import { renderToString as renderToStringUntyped } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type CookieConsentAdapter,
  createVanillaCookieConsentAdapter,
  useCookieConsent,
} from "../index.js";

const renderToString = renderToStringUntyped as (node: ReactNode) => string;

function createFakeAdapter(accepted: Record<string, boolean | null>) {
  const listeners = new Set<() => void>();
  const adapter: CookieConsentAdapter = {
    readCategory: (category) => accepted[category] ?? null,
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  const notifyListeners = () => {
    for (const listener of listeners) listener();
  };
  return { adapter, notifyListeners };
}

describe("useCookieConsent", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("returns caller-defined categories, null before the CMP answers, live after", () => {
    const accepted: Record<string, boolean | null> = { analytics: null, marketing: null };
    const { adapter, notifyListeners } = createFakeAdapter(accepted);
    const { result } = renderHook(() =>
      useCookieConsent(["analytics", "marketing"], adapter),
    );
    expect(result.current).toEqual({ analytics: null, marketing: null });

    accepted.analytics = true;
    accepted.marketing = false;
    act(() => notifyListeners());
    expect(result.current).toEqual({ analytics: true, marketing: false });
  });

  it("reads every category as null on the server", () => {
    const { adapter } = createFakeAdapter({ analytics: true });
    function Probe() {
      const consent = useCookieConsent(["analytics"], adapter);
      return createElement("span", null, String(consent.analytics));
    }
    expect(renderToString(createElement(Probe))).toContain("null");
  });

  it("keeps the same record while nothing changes", () => {
    const { adapter, notifyListeners } = createFakeAdapter({ analytics: true });
    const { result } = renderHook(() => useCookieConsent(["analytics"], adapter));
    const firstConsent = result.current;
    act(() => notifyListeners());
    expect(result.current).toBe(firstConsent);
  });

  it("the default adapter reads the vanilla-cookieconsent global and its events", () => {
    vi.stubGlobal("CookieConsent", {
      acceptedCategory: (category: string) => category === "necessary",
    });
    const { result } = renderHook(() => useCookieConsent(["necessary", "analytics"]));
    expect(result.current).toEqual({ necessary: true, analytics: false });

    vi.stubGlobal("CookieConsent", { acceptedCategory: () => true });
    act(() => void window.dispatchEvent(new Event("cc:onChange")));
    expect(result.current).toEqual({ necessary: true, analytics: true });
  });

  it("the default adapter degrades to null when no CMP global exists", () => {
    const { result } = renderHook(() => useCookieConsent(["analytics", "marketing"]));
    expect(result.current).toEqual({ analytics: null, marketing: null });
  });

  it("the default adapter ignores a global that isn't the CookieConsent API", () => {
    vi.stubGlobal("CookieConsent", { somethingElse: true });
    const { result } = renderHook(() => useCookieConsent(["analytics"]));
    expect(result.current).toEqual({ analytics: null });
  });

  it("re-reads when the category list changes", () => {
    const { adapter } = createFakeAdapter({ analytics: true, marketing: false });
    const { result, rerender } = renderHook(
      ({ categories }) => useCookieConsent(categories, adapter),
      { initialProps: { categories: ["analytics"] } },
    );
    expect(result.current).toEqual({ analytics: true });

    rerender({ categories: ["analytics", "marketing"] });
    expect(result.current).toEqual({ analytics: true, marketing: false });
  });

  it("reads a passed vanilla-cookieconsent instance (the ESM build path)", () => {
    let isAnalyticsAccepted = false;
    const instance = {
      acceptedCategory: (category: string) =>
        category === "analytics" && isAnalyticsAccepted,
    };
    const adapter = createVanillaCookieConsentAdapter(instance);
    const { result } = renderHook(() => useCookieConsent(["analytics"], adapter));
    expect(result.current).toEqual({ analytics: false });

    // The adapter also listens on document — some builds dispatch there.
    isAnalyticsAccepted = true;
    act(() => void document.dispatchEvent(new Event("cc:onConsent")));
    expect(result.current).toEqual({ analytics: true });
  });

  it("re-wires the subscription when the adapter identity changes", () => {
    const firstUnsubscribe = vi.fn();
    const firstAdapter: CookieConsentAdapter = {
      readCategory: () => false,
      subscribe: () => firstUnsubscribe,
    };
    const accepted: Record<string, boolean | null> = { analytics: true };
    const second = createFakeAdapter(accepted);
    const { result, rerender } = renderHook(
      ({ adapter }) => useCookieConsent(["analytics"], adapter),
      { initialProps: { adapter: firstAdapter } },
    );
    expect(result.current).toEqual({ analytics: false });

    rerender({ adapter: second.adapter });
    expect(firstUnsubscribe).toHaveBeenCalledTimes(1); // old adapter released
    expect(result.current).toEqual({ analytics: true }); // re-read through the new one

    // The new subscription is live: a change it reports reaches the hook.
    accepted.analytics = false;
    act(() => second.notifyListeners());
    expect(result.current).toEqual({ analytics: false });
  });

  it("unsubscribes from the adapter on unmount", () => {
    const unsubscribe = vi.fn();
    const adapter: CookieConsentAdapter = {
      readCategory: () => true,
      subscribe: () => unsubscribe,
    };
    const { unmount } = renderHook(() => useCookieConsent(["analytics"], adapter));
    expect(unsubscribe).not.toHaveBeenCalled();
    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
