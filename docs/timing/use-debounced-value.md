# useDebouncedValue

[← All hooks](../README.md)

A debounced copy of a fast-changing value.

```ts
useDebouncedValue<T>(value: T, delayMs?: number): T // delayMs default: 300
```

The copy updates only once `delayMs` milliseconds pass without `value` changing again. Each change restarts the wait, so the copy settles on the last value. That's debouncing, which waits for a pause, unlike throttling, which runs at most once per interval. The first render returns `value` as it is.

Use it for expensive work driven by fast input, such as a search request as the user types.

**Accessibility.** When the debounced work updates results, announce the outcome, such as "12 results", through a live region that's already on the page.

The following search box queries products once the user pauses typing, and announces the result count:

```tsx
import { useEffect, useId, useState } from "react";
import { useDebouncedValue } from "@timonwa/react-hooks";

type ProductSearchProps = { searchProducts: (query: string) => Promise<string[]> };

export function ProductSearch({ searchProducts }: ProductSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const inputId = useId();

  useEffect(() => {
    if (!debouncedQuery) return;
    let isCurrent = true;
    searchProducts(debouncedQuery).then(
      (names) => {
        if (!isCurrent) return;
        setResults(names);
        setStatus(`${names.length} results`);
      },
      () => {
        if (isCurrent) setStatus("Search failed. Try again.");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [debouncedQuery, searchProducts]);

  return (
    <div role="search">
      <label htmlFor={inputId}>Search products</label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status">{status}</p>
      <ul>
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}
```
