# useBeforeUnload

[← All hooks](../README.md)

Asks the browser to confirm before the user reloads, closes or leaves the page.

```ts
useBeforeUnload(enabled: boolean): void
```

While `enabled` is true, the browser asks the user to confirm before the page is reloaded, closed or left for another site. Use it for unsaved edits, uploads in flight or anything shown once that would be lost. Browsers show their own wording, so a custom message isn't possible.

Navigation inside a client-side router, such as its links or Back within the app, never fires `beforeunload`. Guard those moves with your router instead.

Pass `false` once the work is saved. The listener is attached only while `enabled` is true, because a standing one keeps some browsers from caching the page for instant Back and Forward.

**Accessibility.** Nothing to wire up: the confirmation is the browser's own dialog.

The following note editor asks for confirmation while the text differs from what was last saved:

```tsx
import { useId, useState } from "react";
import { useBeforeUnload } from "@timonwa/react-hooks";

type NoteEditorProps = {
  initialText: string;
  onSave: (text: string) => Promise<void>;
};

export function NoteEditor({ initialText, onSave }: NoteEditorProps) {
  const [text, setText] = useState(initialText);
  const [savedText, setSavedText] = useState(initialText);
  const [status, setStatus] = useState("");
  const fieldId = useId();
  useBeforeUnload(text !== savedText);

  const save = async () => {
    try {
      await onSave(text);
      setSavedText(text);
      setStatus("Saved");
    } catch {
      setStatus("Couldn't save your note. Try again.");
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label htmlFor={fieldId}>Note</label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit">Save</button>
      <p role="status">{status}</p>
    </form>
  );
}
```
