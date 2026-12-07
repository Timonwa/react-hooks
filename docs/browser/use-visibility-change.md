# useVisibilityChange

[← All hooks](../README.md)

Callbacks when the tab is hidden or becomes visible again.

```ts
useVisibilityChange(options: {
  onVisible?: () => void;
  onHidden?: () => void;
  enabled?: boolean; // default: true
}): void
```

Tracks browser tab visibility via the Page Visibility API — refetch on tab focus instead of polling on a timer.

```tsx
useVisibilityChange({
  onVisible: () => refetchNotifications(),
  onHidden: () => pauseExpensiveWork(),
});
```
