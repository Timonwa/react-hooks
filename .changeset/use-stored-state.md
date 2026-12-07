---
"@timonwa/react-hooks": minor
---

`useStoredState` changes:

- Add a `parse` option that checks the stored JSON and returns it typed. Throw from it to use the fallback when the stored value is the wrong shape.
- A component that mounts after the page has hydrated now shows the stored value on its first render. Before, it showed the fallback for one render.
- Its types are exported as `UseStoredStateOptions` and `UseStoredStateResult`.

Don't keep tokens or personal data in it: any script on the page can read Web Storage.

See the [useStoredState docs](https://github.com/Timonwa/react-hooks/blob/main/docs/browser/use-stored-state.md).
