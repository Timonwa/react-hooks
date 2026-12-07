# useStoredState

[← All hooks](../README.md)

`useState` persisted to localStorage or sessionStorage, hydration-safe and synced across tabs.

```ts
useStoredState<T>(
  key: string,
  fallback: T,
  options?: { storage?: "local" | "session" }, // default: "local"
): readonly [value: T, setValue: (next: T | ((previous: T) => T)) => void, isLoaded: boolean]
```

`useState` that survives a refresh, stored as JSON. Storage is read in an effect after mount, so a server-rendered page hydrates with `fallback` and then picks up the stored value; `isLoaded` turns true once that read has happened, for UI that would otherwise flash the fallback (a dismissed notice reappearing for a frame). The setter writes straight to storage, so the fallback is never written over a stored value. Other components using the same key stay in step, in this tab and in other tabs (through the `storage` event). Use `storage: "session"` for state that should end with the tab. A value that isn't valid JSON, or storage that's blocked or full, falls back quietly.

```tsx
const [cart, setCart, isLoaded] = useStoredState<CartItem[]>("cart", []);
setCart((items) => [...items, item]);

const [dismissed, setDismissed, isLoaded] = useStoredState("notice:billing", false, { storage: "session" });
if (!isLoaded || dismissed) return null;
```
