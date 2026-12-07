# usePanelParam

[← All hooks](../README.md)

A drawer or dialog whose open state is a search param.

```ts
usePanelParam(key: string): {
  value: string | null;              // what's open, or null
  isOpen: boolean;
  open: (value?: string) => void;    // default value: "1", for a panel that's only open or closed
  close: () => void;
  hrefFor: (value: string) => Route; // a real link that opens it, keeping the other params
}
```

A drawer or dialog whose open state is a search param (`?edit=evt_1`, or `?import=1` for a panel with no id), so it survives refresh and sharing, and Back closes it. `open` pushes a history entry. `close` goes back to the entry before it, or, when the reader arrived on a shared link with the panel already open, replaces the URL without the param so Back still leaves the page. Switching what's open — the next row's details while the panel is already showing one — replaces the entry instead, so Back closes the panel rather than stepping through every row viewed. Use `hrefFor` for row links, so the panel opens from a real anchor that can also be opened in a new tab. Name panel keys so they don't clash with a list's `filterKeys`.

**Accessibility.** The hook only owns the URL; the panel still needs the dialog behaviour. Render it with [`useOverlayDismiss`](../overlays/use-overlay-dismiss.md) (focus moves in, Tab is trapped, Escape closes, focus returns), `role="dialog"`, `aria-modal="true"`, and an `aria-labelledby` pointing at its heading. Escape should call `close`, so it updates the URL like the close button does.

```tsx
const panel = usePanelParam("edit");

<Link href={panel.hrefFor(event.id)}>Edit</Link>;
<Drawer open={panel.isOpen} onClose={panel.close}>
  {panel.value && <EditEventForm id={panel.value} />}
</Drawer>;
```
