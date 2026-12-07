"use client";

import { findFirstErrorMessage } from "@timonwa/app-utilities";
import { useCallback } from "react";
import {
  type ElementRefObject,
  scrollElementIntoView,
  type UseScrollIntoViewOptions,
  useScrollIntoView,
} from "./use-scroll-into-view.js";

// Minimal ambient declaration — the package targets the DOM and doesn't pull in
// @types/node; bundlers still statically replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

export type UseFormErrorScrollOptions = UseScrollIntoViewOptions & {
  shouldFocus?: boolean;
};

export type UseFormErrorScrollResult<T extends HTMLElement> = {
  ref: ElementRefObject<T>;
  scrollIntoView: () => void;
  onInvalid: (errors: unknown) => void;
};

/**
 * Brings a form's errors into view when submit-time validation fails, and
 * surfaces the first error message. Attach `ref` to the form (or the
 * scrollable container around it) and pass `onInvalid` to your form library's
 * invalid-submit callback — it matches react-hook-form's
 * `handleSubmit(onValid, onInvalid)` second argument, but any nested errors
 * object works. `onError` receives the first nested error message, for a
 * top-of-form alert. The second argument forwards `useScrollIntoView` options
 * (`offset`, `block`, `behavior`).
 *
 * Scrolling alone tells keyboard and screen-reader users nothing, so focus
 * moves to the form's error summary (`[data-error-summary]`) if it has one,
 * with the form scrolled into view; otherwise the first `[aria-invalid="true"]`
 * field is scrolled into view and focused (WCAG 3.3.1, 2.4.3). With
 * `shouldFocus: false`, where the form library already focuses the field, it
 * only scrolls the form.
 *
 * @param onError - Receives the first error message, or undefined when the errors hold none
 * @param options.shouldFocus - Move focus to the error summary or first invalid field (default: true)
 *
 * @example
 * // A form with an alert at the top
 * const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>((firstMessage) =>
 *   setApiError(firstMessage ?? "Please fill in all required fields."),
 * );
 * return <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>…</form>;
 */
export function useFormErrorScroll<T extends HTMLElement = HTMLElement>(
  onError?: (firstMessage: string | undefined) => void,
  { shouldFocus = true, ...scrollOptions }: UseFormErrorScrollOptions = {},
): UseFormErrorScrollResult<T> {
  const isFocusing = shouldFocus;
  const { ref, scrollIntoView } = useScrollIntoView<T>(scrollOptions);
  const { offset, block, behavior } = scrollOptions;

  const onInvalid = useCallback(
    (errors: unknown) => {
      // Surface the raw error tree in dev (bundlers inline NODE_ENV, so the
      // branch is dropped from production builds). Helps diagnose nested
      // errors the user can't see, e.g. a leaf field hidden by conditional UI.
      if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        console.error("Form validation errors:", errors);
      }
      onError?.(findFirstErrorMessage(errors));
      // A frame later, by which time the error alert and the fields'
      // aria-invalid have rendered.
      requestAnimationFrame(() => {
        const container = ref.current;
        if (!container) return;
        const summary = isFocusing
          ? container.querySelector<HTMLElement>("[data-error-summary]")
          : null;
        const invalidField =
          isFocusing && !summary
            ? container.querySelector<HTMLElement>('[aria-invalid="true"]')
            : null;
        // On a long form the first invalid field can sit far below its top,
        // so it's the field that comes into view, not the form.
        scrollElementIntoView(invalidField ?? container, { offset, block, behavior });
        if (summary) {
          // A summary is usually a plain div; -1 makes it focusable without adding a tab stop.
          if (!summary.hasAttribute("tabindex")) summary.setAttribute("tabindex", "-1");
          summary.focus({ preventScroll: true });
        } else {
          invalidField?.focus({ preventScroll: true });
        }
      });
    },
    [onError, isFocusing, ref, offset, block, behavior],
  );

  return { ref, scrollIntoView, onInvalid };
}
