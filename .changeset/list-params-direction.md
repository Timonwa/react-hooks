---
"@timonwa/react-hooks": minor
---

**Renamed**: cursor list params now name the cursor's direction `direction` instead of `dir`. Replace `params.dir` with `params.direction`. The URL and the API query keep their `dir` key, so existing links and your API don't change. `getListPageRange` takes `direction` too.

See the [list params docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/list-params.md).
