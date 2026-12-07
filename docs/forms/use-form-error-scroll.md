# useFormErrorScroll

[← All hooks](../README.md)

On an invalid submit, scrolls to the errors and moves focus to the error summary or first invalid field.

```ts
useFormErrorScroll<T extends HTMLElement = HTMLElement>(
  onError?: (firstMessage: string | undefined) => void,
  options?: UseFormErrorScrollOptions,
): UseFormErrorScrollResult<T>

type UseFormErrorScrollOptions = UseScrollIntoViewOptions & {
  shouldFocus?: boolean; // default: true
};

type UseFormErrorScrollResult<T extends HTMLElement> = {
  ref: ElementRefObject<T>;
  scrollIntoView: () => void;
  onInvalid: (errors: unknown) => void;
};
```

Attach `ref` to the form, or to the scrollable container around it, and pass `onInvalid` to your form library's invalid-submit callback. It matches the second argument of react-hook-form's `handleSubmit(onValid, onInvalid)`, but any nested errors object works.

`onInvalid` calls `onError` with the first `message` it finds in the errors object, or `undefined` when there's none. Show that message in an alert at the top of the form. In development builds, `onInvalid` also logs the whole errors object, which helps find an error on a field hidden by conditional UI.

One animation frame later, once the alert and the fields' `aria-invalid` have rendered, the hook moves the user to the errors:

- **With an error summary:** when the container holds an element marked `data-error-summary`, the hook scrolls the container into view and focuses the summary. It adds `tabindex="-1"` to the summary when it has none.
- **Without a summary:** the hook scrolls the first field with `aria-invalid="true"` into view and focuses it.
- **With neither:** the hook scrolls the container into view.

The scroll uses the `offset`, `block` and `behavior` options, which work as in [`useScrollIntoView`](use-scroll-into-view.md), and is instant when the user prefers reduced motion. Set `shouldFocus: false` when your form library already focuses the first invalid field; the hook then only scrolls the container. The returned `scrollIntoView` scrolls the container on demand.

**Accessibility.** The hook finds errors through markup you provide (WCAG 3.3.1 and 2.4.3). Set `aria-invalid="true"` on each invalid field and link it to its message with `aria-describedby`. Give every field a visible label, and mark the summary with `data-error-summary`.

The following sign-up form validates on submit, shows a summary and lets the hook focus it:

```tsx
import { type FormEvent, useId, useState } from "react";
import { useFormErrorScroll } from "@timonwa/react-hooks";

type SignupErrors = { email?: { message: string } };

export function SignupForm({ onSignup }: { onSignup: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<SignupErrors>({});
  const [summary, setSummary] = useState<string | null>(null);
  const emailId = useId();
  const errorId = `${emailId}-error`;
  const { ref, onInvalid } = useFormErrorScroll<HTMLFormElement>((firstMessage) =>
    setSummary(firstMessage ?? "Check the fields marked as invalid."),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: SignupErrors = email.includes("@")
      ? {}
      : { email: { message: "Enter an email address, like name@example.com." } };
    setErrors(nextErrors);
    if (nextErrors.email) {
      onInvalid(nextErrors);
      return;
    }
    setSummary(null);
    onSignup(email).catch(() => setSummary("We couldn't sign you up. Try again."));
  };

  return (
    <form ref={ref} onSubmit={handleSubmit} noValidate>
      {summary && (
        <div role="alert" data-error-summary>
          {summary}
        </div>
      )}
      <label htmlFor={emailId}>Email</label>
      <input
        id={emailId}
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        aria-invalid={errors.email ? true : undefined}
        aria-describedby={errors.email ? errorId : undefined}
      />
      {errors.email && <p id={errorId}>{errors.email.message}</p>}
      <button type="submit">Sign up</button>
    </form>
  );
}
```
