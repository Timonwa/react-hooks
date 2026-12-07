---
"@timonwa/react-hooks": minor
---

**Behavior change**: `usePanelParam` now tracks the panel's history entry however the panel was opened. A panel opened by a link to its URL, or by another `usePanelParam` instance, now closes with Back like one opened by `open()`. Before, closing it replaced the URL and left a duplicate entry behind. When a list filter or page changes while the panel is open, `close()` now replaces the URL instead of going back. Closing no longer undoes that change.

For row links, use `<Link href={panel.getHref(id)} replace={panel.isOpen}>`, so a link opened while the panel shows another row replaces the entry as `open()` does.

**Renamed**: `hrefFor` is now `getHref`, and the `PanelParam` type is now `UsePanelParamResult`; rename them where you use them.

See the [usePanelParam docs](https://github.com/Timonwa/react-hooks/blob/main/docs/next/use-panel-param.md).
