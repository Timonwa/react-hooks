---
"@timonwa/react-hooks": minor
---

When the blob passed to `useObjectUrl` changes, the hook now returns `null` for that render. Before, it returned the previous blob's URL, which it was about to revoke. Nothing renders with a URL that has stopped working.

See the [useObjectUrl docs](https://github.com/Timonwa/react-hooks/blob/main/docs/files/use-object-url.md).
