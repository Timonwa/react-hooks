# useFormErrorScroll

[← All hooks](../README.md)

On invalid submit, scrolls the form into view and moves focus to the error summary or first invalid field.

```ts
useFormErrorScroll<T extends HTMLElement = HTMLElement>(
  onError?: (firstMessage: string | undefined) => void,
  options?: UseScrollIntoViewOptions & { // offset / block / behavior, as in useScrollIntoView
    focus?: boolean; // default: true — move focus to the error summary or first invalid field
  },
): { ref: RefObject<T | null>; scrollIntoView: () => void; onInvalid: (errors: unknown) => void }
```

Scrolls a form back into view and surfaces the first leaf error message when submit-time validation fails. Wire `ref` to the scrollable container (usually the form element itself) and pass `onInvalid` to your form library's invalid-submit callback — it matches the shape of react-hook-form's `handleSubmit(onValid, onInvalid)` second argument, but any nested errors object works. The optional `onError` callback receives the first nested error message — surface it in a top-of-form alert if you have one, otherwise rely on inline field errors becoming visible as the form scrolls. By default the form lands at the top (`block: "start"`); pass scroll options to land it elsewhere. In development builds the raw error tree is also logged, which helps diagnose errors on fields hidden by conditional UI.

**Focus follows the scroll.** Scrolling alone tells keyboard and screen-reader users nothing, so after the scroll, focus moves to the form's error summary — any element marked `data-error-summary`, made focusable for you — or, without one, to the first field with `aria-invalid="true"` (WCAG 3.3.1 and 2.4.3). For that to work, set `aria-invalid` on invalid fields and link each to its message with `aria-describedby`. Pass `focus: false` when your form library already focuses the first invalid field and you don't use a summary.

```tsx
// With a top-of-form alert, which takes focus
const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>(
  (firstMessage) => setFormError(firstMessage ?? "Please fill in all required fields."),
);
return (
  <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>
    {formError && <div role="alert" data-error-summary>{formError}</div>}
    …
  </form>
);

// Without one — just scroll so the inline field errors come into view
const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>();
return <form ref={ref} onSubmit={handleSubmit(onValid, onInvalid)}>…</form>;
```
