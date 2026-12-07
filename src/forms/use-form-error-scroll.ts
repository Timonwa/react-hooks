/**
 * @description Scrolls a form back into view and surfaces the first leaf error
 * message when submit-time validation fails. Wire `ref` to the scrollable
 * container (usually the form element itself) and pass `onInvalid` to your form
 * library's invalid-submit callback — it matches the shape of react-hook-form's
 * `handleSubmit(onValid, onInvalid)` second argument, but any nested errors
 * object works. The optional `onError` callback receives the first nested error
 * message — surface it in a top-of-form alert if you have one, otherwise rely
 * on inline field errors becoming visible as the form scrolls. The second
 * argument forwards `useScrollIntoView` options (`offset`, `block`, `behavior`)
 * for when the top of the form isn't the right landing position.
 *
 * Scrolling alone tells keyboard and screen-reader users nothing, so focus
 * then moves to the form's error summary (`[data-error-summary]`) if it has
 * one, else to the first `[aria-invalid="true"]` field (WCAG 3.3.1, 2.4.3).
 * Pass `focus: false` where the form library already focuses the field.
 *
 * @example
 * // form with top apiError Alert
 * const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>(
 *   (firstMessage) => setApiError(firstMessage ?? "Please fill in all required fields.")
 * );
 * return <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>…</form>;
 *
 * @example
 * // form without a top alert — just scroll so red inline errors come into view
 * const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>();
 * return <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>…</form>;
 */

"use client";

import { findFirstErrorMessage } from "@timonwa/app-utilities";
import { useCallback } from "react";
import {
  type UseScrollIntoViewOptions,
  useScrollIntoView,
} from "./use-scroll-into-view.js";

// Minimal ambient declaration — the package targets the DOM and doesn't pull in
// @types/node; bundlers still statically replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

export type UseFormErrorScrollOptions = UseScrollIntoViewOptions & {
  /** Move focus to the error summary or first invalid field (default: true). */
  focus?: boolean;
};

function focusFirstError(container: HTMLElement) {
  const summary = container.querySelector<HTMLElement>("[data-error-summary]");
  if (summary) {
    // A summary is usually a plain div; -1 makes it focusable without adding a tab stop.
    if (!summary.hasAttribute("tabindex")) summary.setAttribute("tabindex", "-1");
    summary.focus({ preventScroll: true });
    return;
  }
  container
    .querySelector<HTMLElement>('[aria-invalid="true"]')
    ?.focus({ preventScroll: true });
}

export function useFormErrorScroll<T extends HTMLElement = HTMLElement>(
  onError?: (firstMessage: string | undefined) => void,
  { focus = true, ...scrollOptions }: UseFormErrorScrollOptions = {},
) {
  const { ref, scrollIntoView } = useScrollIntoView<T>(scrollOptions);

  const onInvalid = useCallback(
    (errors: unknown) => {
      // Surface the raw error tree in dev (bundlers inline NODE_ENV, so the
      // branch is dropped from production builds). Helps diagnose nested
      // errors the user can't see, e.g. a leaf field hidden by conditional UI.
      if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        console.error("Form validation errors:", errors);
      }
      onError?.(findFirstErrorMessage(errors));
      scrollIntoView();
      if (!focus) return;
      // Queued after the scroll's own frame, by which time the error alert and
      // the fields' aria-invalid have rendered; preventScroll keeps the scroll.
      requestAnimationFrame(() => {
        if (ref.current) focusFirstError(ref.current);
      });
    },
    [scrollIntoView, onError, focus, ref],
  );

  return { ref, scrollIntoView, onInvalid };
}
