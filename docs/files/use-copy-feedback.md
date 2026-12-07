# useCopyFeedback

[← All hooks](../README.md)

Clipboard write plus the transient "Copied" state.

```ts
useCopyFeedback(feedbackMs?: number): { // feedbackMs default: 2000
  copy: (text: string, key?: string) => Promise<boolean>;
  isCopied: (key?: string) => boolean;
  copiedKey: string | null;
}
```

Clipboard write plus the transient "Copied" state every copy button repeats. The state is keyed rather than boolean so a **list** can show feedback on just the row that was copied; callers with a single button ignore the key entirely. `copy` returns whether the write succeeded rather than handling failure itself — the clipboard is blocked in insecure (non-HTTPS) contexts, and each app words that error differently.

Announce the state change to screen readers with an `aria-live` region — the visual label swap alone is silent:

```tsx
// Single button
const { copy, isCopied } = useCopyFeedback();
<button onClick={() => copy(inviteUrl)}>
  <span aria-live="polite">{isCopied() ? "Copied!" : "Copy link"}</span>
</button>;

// List — each row keys its own feedback
const { copy, isCopied } = useCopyFeedback();
{tokens.map((t) => (
  <button key={t.id} onClick={() => copy(t.value, t.id)}>
    {isCopied(t.id) ? "Copied!" : "Copy"}
  </button>
))}
```
