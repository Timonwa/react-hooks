# usePageTitle

[← All hooks](../README.md)

Page-declared titles rendered by a shared header (the Linear/Notion pattern).

```ts
PageTitleProvider(props: { children: ReactNode })
usePageTitle(title?: string): { title: string | null; setTitle: (title: string | null) => void }
```

Shell-rendered page titles — the Linear/Notion pattern where the page declares its title and a shared header displays it. Wrap the layout once with `<PageTitleProvider>`; pages call `usePageTitle("…")` to register their title for as long as they're mounted, and the header/navbar calls `usePageTitle()` with no argument to read it. Titles clear on unmount, so navigating away resets the header automatically.

```tsx
// In the layout, once:
<PageTitleProvider>
  <Header />
  {children}
</PageTitleProvider>;

// In a page:
usePageTitle("Events");

// In the header:
const { title } = usePageTitle();
return <h1>{title ?? "Dashboard"}</h1>;
```
