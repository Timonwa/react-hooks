# ThemeProvider, useTheme and ThemeScript

[← All hooks](../README.md)

Light/dark/system theme with persistence and no flash of the wrong theme.

```ts
ThemeProvider(props: { children; storageKey?; defaultTheme?; attribute?; nonce? })
useTheme(): { theme; resolvedTheme; setTheme }
ThemeScript(props: { storageKey?; defaultTheme?; attribute?; nonce? })
```

Light/dark/system theme management for any React app. The user's choice persists in `localStorage`, `"system"` follows the OS `prefers-color-scheme` live, and the resolved theme is written to `<html>` as either a `.dark` class or a `data-theme` attribute — your stylesheets key off whichever you pick. The provider inlines a tiny pre-hydration script that applies the stored theme before first paint, so SSR'd pages never flash the wrong theme. It also sets `color-scheme` on `<html>`, so native scrollbars, form controls and date pickers match the theme instead of staying light, and a choice made in another tab applies in this one.

**`ThemeProvider` props**

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `storageKey` | `string` | `"theme"` | localStorage key the choice persists under |
| `defaultTheme` | `"light" \| "dark" \| "system"` | `"system"` | Theme used before a stored choice exists |
| `attribute` | `"class" \| "data-theme"` | `"class"` | Write a `.dark` class or a `data-theme="light" \| "dark"` attribute to `<html>` |
| `nonce` | `string` | — | Your CSP nonce, so a strict Content-Security-Policy lets the inline pre-paint script run |

**`useTheme()` returns**

- `theme` — the user's choice: `"light" | "dark" | "system"`.
- `resolvedTheme` — what is actually applied right now: `"light" | "dark"` (system resolved to one of the two).
- `setTheme(next)` — persists and applies a new choice.

```tsx
import { ThemeProvider, useTheme } from "@timonwa/react-hooks";

// 1. Wrap the app once (root layout / App component). Add suppressHydrationWarning
// to <html> — the pre-hydration script mutates it before React hydrates.
<html lang="en" suppressHydrationWarning>
  <body>
    <ThemeProvider>{children}</ThemeProvider>
  </body>
</html>;

// 2. Consume anywhere below the provider.
function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <select value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")}>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
      <option value="system">System</option>
    </select>
  );
}
```

**Wiring your CSS.** The provider only toggles a class/attribute on `<html>`; any styling approach that can select on it works:

```css
/* Tailwind CSS v4 — manual dark mode, class strategy (attribute="class", the default) */
@custom-variant dark (&:where(.dark, .dark *));

/* Tailwind CSS v4 — data-attribute strategy (attribute="data-theme") */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* Plain CSS variables */
:root { --bg: white; --fg: black; }
.dark { --bg: black; --fg: white; }            /* attribute="class" */
[data-theme="dark"] { --bg: black; --fg: white; } /* attribute="data-theme" */
```

**`ThemeScript`** is rendered by the provider automatically, so you normally never touch it. Export it yourself only when the provider mounts too late to beat first paint (e.g. it's lazy-loaded): place `<ThemeScript />` in `<head>` with the same `storageKey` / `defaultTheme` / `attribute` values as your provider. Running both is harmless — the script is idempotent.
