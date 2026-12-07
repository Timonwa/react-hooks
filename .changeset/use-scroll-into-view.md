---
"@timonwa/react-hooks": minor
---

When the user prefers reduced motion, `useScrollIntoView` now jumps to the element instantly, even on a page whose CSS sets `scroll-behavior: smooth`. Before, that CSS made it scroll smoothly anyway. The types are exported as `UseScrollIntoViewOptions` and `UseScrollIntoViewResult`.

The `ref` that `useScrollIntoView` and `useFormErrorScroll` return can now be passed to a JSX `ref` in apps on React 18's types, where it was rejected before. Its type, `ElementRefObject<T>`, matches whichever React version the app has installed.

See the [useScrollIntoView docs](https://github.com/Timonwa/react-hooks/blob/main/docs/forms/use-scroll-into-view.md).
