# useBeforeUnload

[← All hooks](../README.md)

Asks the browser to confirm before the page is reloaded or closed.

```ts
useBeforeUnload(enabled: boolean): void
```

While `enabled`, the browser asks for confirmation before the page is reloaded, closed, or left for another site — for unsaved edits, uploads in flight, or anything shown once that would be lost. Browsers show their own wording; a custom message isn't possible. Navigation inside a client-side router (its links, Back within the app) never fires `beforeunload`, so that needs a router-level guard. Pass `false` as soon as the work is saved: the listener is only attached while enabled, because a standing one keeps some browsers from caching the page for instant Back and Forward.

```tsx
useBeforeUnload(form.formState.isDirty);
```
