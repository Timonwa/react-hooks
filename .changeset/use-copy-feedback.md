---
"@timonwa/react-hooks": minor
---

`useCopyFeedback` fixes for its "Copied" state:

- Copying again, even the same text, restarts the wait. Before, the first copy's timer cut the second one's "Copied" state short.
- Unmounting the component cancels the pending reset.

The result type is exported as `UseCopyFeedbackResult`.

See the [useCopyFeedback docs](https://github.com/Timonwa/react-hooks/blob/main/docs/files/use-copy-feedback.md).
