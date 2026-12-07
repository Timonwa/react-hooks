# useDebouncedValue

[← All hooks](../README.md)

Debounced copy of a fast-changing value.

```ts
useDebouncedValue<T>(value: T, delay?: number): T // delay default: 300ms
```

Returns a debounced copy of `value` that only updates after `delay` ms have elapsed without `value` changing again — for throttling expensive work driven by fast-changing input, like firing a search request as the user types.

```tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebouncedValue(query, 300);

useEffect(() => {
  if (debouncedQuery) search(debouncedQuery);
}, [debouncedQuery]);
```
