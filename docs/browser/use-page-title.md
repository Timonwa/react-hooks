# usePageTitle

[← All hooks](../README.md)

A title the page declares and a shared header displays.

```ts
PageTitleProvider(props: PageTitleProviderProps): JSX.Element
usePageTitle(title?: string): UsePageTitleResult

type PageTitleProviderProps = { children: ReactNode };

type UsePageTitleResult = {
  title: string | null;
  setTitle: (title: string | null) => void;
};
```

This is the heading in your app's shell, not the document `<title>`. Wrap the layout once with `<PageTitleProvider>`. A page calls `usePageTitle("Events")` to register its title for as long as it's mounted, and the header calls `usePageTitle()` with no argument to read it. The title clears when the page unmounts, so navigating away resets the header. Use `setTitle` to change it later, such as once a record's name has loaded.

`usePageTitle` throws when it's called outside a `<PageTitleProvider>`.

**Accessibility.** The hook doesn't set the document `<title>`, which screen readers announce on navigation; set that separately, such as through your framework's metadata. Render the shell title as the page's one `<h1>`.

The following layout renders the registered title in its header, and the events page registers its own:

```tsx
import type { ReactNode } from "react";
import { PageTitleProvider, usePageTitle } from "@timonwa/react-hooks";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <PageTitleProvider>
      <AppHeader />
      <main>{children}</main>
    </PageTitleProvider>
  );
}

function AppHeader() {
  const { title } = usePageTitle();
  return (
    <header>
      <h1>{title ?? "Dashboard"}</h1>
    </header>
  );
}

export function EventsPage() {
  usePageTitle("Events");
  return <p>Your upcoming events.</p>;
}
```
