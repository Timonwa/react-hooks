# useCopyFeedback

[← All hooks](../README.md)

A clipboard write plus the short-lived "Copied" state every copy button repeats.

```ts
useCopyFeedback(feedbackMs?: number): UseCopyFeedbackResult // feedbackMs default: 2000

type UseCopyFeedbackResult = {
  copy: (text: string, key?: string) => Promise<boolean>;
  isCopied: (key?: string) => boolean;
  copiedKey: string | null;
};
```

`copy` writes `text` to the clipboard and resolves to whether it worked. It never rejects: it resolves `false` when the clipboard is missing or blocked, such as outside a secure (HTTPS) context. Handle that case yourself, because each app words it differently.

After a successful copy, `copiedKey` holds the copy's key and `isCopied(key)` is `true` for `feedbackMs` milliseconds. Keys let a list show feedback on the one row that was copied. With a single button, leave the key out: it defaults to `"single"`, so `isCopied()` works without an argument and `copiedKey` reads `"single"`.

A second copy, even of the same key, restarts the wait instead of being cut short by the first copy's timer. The timer is cleared on unmount, and a copy that resolves after unmount changes nothing.

To offer the device's own share sheet where there is one, see [`useCanShareNatively`](../browser/use-can-share-natively.md).

**Accessibility.** A label that changes inside the button is silent to screen readers. Announce the result through a live region that's on the page before the copy, outside the button. Keep the button enabled and its name the same, so focus stays on it.

The following button copies an invite link and announces the result next to it:

```tsx
import { useState } from "react";
import { useCopyFeedback } from "@timonwa/react-hooks";

export function CopyInviteLink({ inviteUrl }: { inviteUrl: string }) {
  const { copy, isCopied } = useCopyFeedback();
  const [hasFailed, setHasFailed] = useState(false);

  const copyLink = async () => {
    const isSaved = await copy(inviteUrl);
    setHasFailed(!isSaved);
  };

  const failure = hasFailed ? "Couldn't copy. Select the link and copy it instead." : "";
  return (
    <>
      <button type="button" onClick={() => void copyLink()}>
        Copy invite link
      </button>
      <span role="status">{isCopied() ? "Link copied" : failure}</span>
    </>
  );
}
```

The following list keys each copy by its token's id, so the "Copied" mark shows on the row that was copied:

```tsx
import { useState } from "react";
import { useCopyFeedback } from "@timonwa/react-hooks";

type ApiToken = { id: string; name: string; value: string };

export function TokenList({ tokens }: { tokens: readonly ApiToken[] }) {
  const { copy, copiedKey, isCopied } = useCopyFeedback();
  const [failure, setFailure] = useState("");
  const copiedToken = tokens.find((token) => token.id === copiedKey);

  const copyToken = async (token: ApiToken) => {
    const isSaved = await copy(token.value, token.id);
    setFailure(isSaved ? "" : `Couldn't copy ${token.name}.`);
  };

  return (
    <>
      <ul>
        {tokens.map((token) => (
          <li key={token.id}>
            {token.name}{" "}
            <button type="button" onClick={() => void copyToken(token)}>
              Copy <span className="sr-only">{token.name}</span>
            </button>
            {isCopied(token.id) && <span aria-hidden="true"> Copied</span>}
          </li>
        ))}
      </ul>
      <p role="status">{copiedToken ? `${copiedToken.name} copied` : failure}</p>
    </>
  );
}
```
