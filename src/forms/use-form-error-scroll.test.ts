import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachRef, mockMatchMedia, stubImmediateRaf } from "../_test-helpers.js";
import { type UseFormErrorScrollOptions, useFormErrorScroll } from "../index.js";

// jsdom has no scrollIntoView; record each call on the element instead.
function makeScrollable<T extends HTMLElement>(element: T) {
  element.scrollIntoView = vi.fn();
  return element;
}

function attachForm(ref: { readonly current: HTMLElement | null }) {
  const form = makeScrollable(document.createElement("form"));
  attachRef(ref, form);
  document.body.append(form);
  return form;
}

function addInvalidField(form: HTMLFormElement) {
  const field = makeScrollable(document.createElement("input"));
  field.setAttribute("aria-invalid", "true");
  form.append(field);
  return field;
}

function renderFormErrorScroll(
  onError?: (firstMessage: string | undefined) => void,
  options?: UseFormErrorScrollOptions,
) {
  const rendered = renderHook(() => useFormErrorScroll(onError, options));
  const form = attachForm(rendered.result.current.ref);
  return { ...rendered, form };
}

describe("useFormErrorScroll", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    stubImmediateRaf();
    // jsdom has no matchMedia; the scroll path reads prefers-reduced-motion.
    mockMatchMedia(false);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("surfaces the first leaf message and scrolls the form", () => {
    const onError = vi.fn();
    const { result, form } = renderFormErrorScroll(onError);

    act(() =>
      result.current.onInvalid({
        venue: { name: { message: "Venue name is required" } },
      }),
    );
    expect(onError).toHaveBeenCalledWith("Venue name is required");
    expect(form.scrollIntoView).toHaveBeenCalled();
  });

  it("scrolls even without an onError callback", () => {
    const { result, form } = renderFormErrorScroll();
    expect(() => act(() => result.current.onInvalid({ name: {} }))).not.toThrow();
    expect(form.scrollIntoView).toHaveBeenCalled();
  });

  it("passes undefined to onError when the tree holds no message", () => {
    const onError = vi.fn();
    const { result } = renderFormErrorScroll(onError);
    act(() => result.current.onInvalid({ venue: { name: {} } }));
    expect(onError).toHaveBeenCalledWith(undefined);
  });

  it("forwards scroll options to the underlying scroll", () => {
    const { result, form } = renderFormErrorScroll(undefined, {
      block: "center",
      offset: 40,
    });
    let marginAtScroll = "";
    vi.mocked(form.scrollIntoView).mockImplementation(() => {
      marginAtScroll = form.style.scrollMargin;
    });

    act(() => result.current.onInvalid({}));
    expect(marginAtScroll).toBe("40px");
    expect(form.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });

  it("logs the raw error tree outside production (dev diagnostic)", () => {
    const { result } = renderFormErrorScroll();
    const errors = { venue: { name: { message: "Required" } } };
    act(() => result.current.onInvalid(errors));
    // Vitest runs with NODE_ENV !== "production", so the dev branch is live.
    expect(consoleErrorSpy).toHaveBeenCalledWith("Form validation errors:", errors);
  });

  it("focuses the error summary when the form has one", () => {
    const { result, form } = renderFormErrorScroll();
    const summary = document.createElement("div");
    summary.setAttribute("data-error-summary", "");
    form.prepend(summary);
    addInvalidField(form);

    act(() => result.current.onInvalid({ name: { message: "Required" } }));
    expect(document.activeElement).toBe(summary);
    expect(summary.getAttribute("tabindex")).toBe("-1");
    expect(form.scrollIntoView).toHaveBeenCalled();
  });

  it("focuses the first invalid field without a summary", () => {
    const { result, form } = renderFormErrorScroll();
    form.append(document.createElement("input"));
    const invalidField = addInvalidField(form);

    act(() => result.current.onInvalid({ name: { message: "Required" } }));
    expect(document.activeElement).toBe(invalidField);
  });

  it("scrolls the first invalid field into view, not the top of the form", () => {
    const { result, form } = renderFormErrorScroll(undefined, { offset: 40 });
    const invalidField = addInvalidField(form);
    let marginAtScroll = "";
    vi.mocked(invalidField.scrollIntoView).mockImplementation(() => {
      marginAtScroll = invalidField.style.scrollMargin;
    });

    act(() => result.current.onInvalid({ name: { message: "Required" } }));
    expect(invalidField.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(marginAtScroll).toBe("40px");
    expect(form.scrollIntoView).not.toHaveBeenCalled();
  });

  it("leaves focus alone and scrolls the form with shouldFocus: false", () => {
    const { result, form } = renderFormErrorScroll(undefined, { shouldFocus: false });
    const invalidField = addInvalidField(form);

    act(() => result.current.onInvalid({ name: { message: "Required" } }));
    expect(document.activeElement).not.toBe(invalidField);
    expect(form.scrollIntoView).toHaveBeenCalled();
  });

  it("does nothing beyond onError while the ref is unattached", () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useFormErrorScroll(onError));
    expect(() => act(() => result.current.onInvalid({}))).not.toThrow();
    expect(onError).toHaveBeenCalledWith(undefined);
  });
});
