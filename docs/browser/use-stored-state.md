# useStoredState

[← All hooks](../README.md)

`useState` persisted to localStorage or sessionStorage, hydration-safe and in step across components and tabs.

```ts
useStoredState<T>(key: string, fallback: T, options?: UseStoredStateOptions<T>): UseStoredStateResult<T>

type UseStoredStateOptions<T> = {
  storage?: "local" | "session"; // default: "local"
  parse?: (raw: unknown) => T;    // default: trust the stored JSON
};

type UseStoredStateResult<T> = readonly [
  value: T,
  setValue: (next: SetStateAction<T>) => void,
  isLoaded: boolean,
];
```

The value is stored as JSON under `key`, and reads as `fallback` until something is stored. Use `storage: "session"` for state that ends when the tab closes.

Storage is read during the first client render. Only the server render and the hydration pass of a server-rendered page use `fallback`, and `isLoaded` is `false` for exactly those renders. A component that mounts later on the client gets the stored value straight away. Use `isLoaded` for UI that would otherwise flash the fallback before the stored value arrives.

The setter takes a value or an updater, like `useState`, and writes to storage at once. Every component using the same key and storage updates with it, in this tab and in other tabs through the `storage` event. When another tab clears storage, the value goes back to `fallback`. When storage refuses a write because it's full or blocked, the component that set the value keeps it in memory, so its UI still updates.

A stored value that isn't valid JSON reads as `fallback`. Without `parse`, the hook trusts the stored JSON to be a `T`. Pass `parse` to check it: return the value typed, or throw to fall back. Use it for keys an older build of your app may have written in another shape.

Don't store tokens or personal data with this hook. Any script running on the page can read Web Storage.

**Accessibility.** Nothing to wire up.

The following setting is remembered across visits, and stays hidden until the stored value is read, so it never flashes unchecked:

```tsx
import { useStoredState } from "@timonwa/react-hooks";

export function CompactViewSetting() {
  const [isCompact, setIsCompact, isLoaded] = useStoredState(
    "settings:compact-view",
    false,
  );
  if (!isLoaded) return null;

  return (
    <label>
      <input
        type="checkbox"
        checked={isCompact}
        onChange={(event) => setIsCompact(event.target.checked)}
      />
      Compact view
    </label>
  );
}
```

The following hook keeps a list of recently viewed products, and uses `parse` to reject anything stored in another shape:

```tsx
import { useStoredState } from "@timonwa/react-hooks";

function parseProductIds(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.every((id) => typeof id === "string")) return raw;
  throw new Error("Not a list of product ids");
}

export function useRecentlyViewed() {
  const [productIds, setProductIds] = useStoredState<string[]>("recently-viewed", [], {
    parse: parseProductIds,
  });

  const addProduct = (id: string) =>
    setProductIds((ids) =>
      [id, ...ids.filter((existing) => existing !== id)].slice(0, 10),
    );

  return { productIds, addProduct };
}
```
