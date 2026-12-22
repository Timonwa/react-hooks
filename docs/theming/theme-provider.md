# ThemeProvider, useTheme and ThemeScript

[← All hooks](../README.md)

Light, dark and system themes, persisted, with no flash of the wrong theme.

```ts
ThemeProvider(props: ThemeProviderProps): JSX.Element
useTheme(): UseThemeResult
ThemeScript(props: ThemeScriptProps): JSX.Element

type ThemeChoice = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";
type ThemeAttribute = "class" | "data-theme";

type ThemeScriptProps = {
  storageKey?: string;          // default: "theme"
  defaultTheme?: ThemeChoice;   // default: "system"
  attribute?: ThemeAttribute;   // default: "class"
  nonce?: string;
  theme?: ThemeChoice;
};

type ThemeProviderProps = ThemeScriptProps & {
  children: ReactNode;
  onThemeChange?: (nextTheme: ThemeChoice) => void;
};

type UseThemeResult = {
  theme: ThemeChoice;
  resolvedTheme: ResolvedTheme;
  setTheme: (nextTheme: ThemeChoice) => void;
};
```

The provider works in any React app, whatever the framework or CSS library. It stores the user's choice in localStorage, and `"system"` follows the operating system's `prefers-color-scheme` live. The resolved theme is written to `<html>` as a `.dark` class or a `data-theme` attribute, and your stylesheets key off whichever you pick. It also sets `color-scheme` on `<html>`, so native scrollbars, form controls and date pickers match the theme. A choice made in another tab applies in this one.

`ThemeProvider` and `ThemeScript` take these props:

| Prop           | Default    | What it does                                                                                    |
| -------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `storageKey`   | `"theme"`  | The localStorage key the choice is stored under                                                 |
| `defaultTheme` | `"system"` | The theme used until the user makes a choice                                                    |
| `attribute`    | `"class"`  | Writes a `.dark` class, or a `data-theme="light"` or `data-theme="dark"` attribute, to `<html>` |
| `nonce`        | none       | The page's CSP nonce, so a strict Content-Security-Policy lets the inline script run            |
| `theme`        | none       | The choice, when you keep it yourself. localStorage is then neither read nor written            |

`ThemeProvider` also takes `onThemeChange`, which it calls with every new choice, whether it's stored or controlled through `theme`.

`useTheme()` returns three values, and throws when it's called outside a `<ThemeProvider>`:

- `theme` is the user's choice: `"light"`, `"dark"` or `"system"`.
- `resolvedTheme` is the theme applied: `"light"` or `"dark"`, with `"system"` resolved to one of them.
- `setTheme(nextTheme)` stores and applies a new choice, then calls `onThemeChange`. When storage refuses the write, the page keeps the choice in memory, per `storageKey`, until it reloads. That choice wins over the older value storage still holds, and it survives the provider remounting.

On a page rendered only in the browser, `theme` and `resolvedTheme` are right from the first render. On the server and during hydration, they read as `defaultTheme`, with `"system"` resolved to `"light"`, and update right after. The inline script has already applied the real theme to `<html>` by then. So style the theme through CSS, and gate anything rendered from `resolvedTheme` on [`useIsClient`](../browser/use-is-client.md) on server-rendered pages.

The provider renders `<ThemeScript>`, an inline script that applies the stored theme to `<html>` before the first paint. It escapes `<` in the values it inlines, so no prop can end the script early. Under a strict Content-Security-Policy, pass the page's nonce: `<ThemeProvider nonce={nonce}>`. A static page with no per-request nonce can allow the script by its hash instead. The hash covers the script's text, which changes with `storageKey`, `defaultTheme` and `attribute`, so recompute it when you change those or upgrade the package.

Where the browser has no `matchMedia`, as in some older webviews, the script resolves `"system"` to light rather than leaving `<html>` untouched.

Render `<ThemeScript>` yourself only when the provider mounts too late to beat the first paint, such as when it's lazy-loaded. Put it in `<head>` with the same `storageKey`, `defaultTheme` and `attribute` as the provider. Running both is safe, because both apply the same theme.

To keep the choice yourself, such as in a cookie the server reads, pass `theme` and save each new choice in `onThemeChange`. The provider then leaves localStorage alone, and its inline script applies `theme` without reading storage, so the server-rendered page and the first paint agree. `"system"` still follows the operating system. Pass the same `theme` to a `<ThemeScript>` you render yourself.

**Accessibility.** Give the theme control a visible label, such as a labeled `<select>` or a radio group, rather than an icon-only button. Check your color contrast in both themes.

The following root layout wraps the app in the provider. `suppressHydrationWarning` on `<html>` covers the attributes the script changes before React hydrates:

```tsx
import type { ReactNode } from "react";
import { ThemeProvider } from "@timonwa/react-hooks";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

The following labeled select lets the user pick a theme anywhere inside the provider:

```tsx
import { useId } from "react";
import { type ThemeChoice, useTheme } from "@timonwa/react-hooks";

const THEME_OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match my device" },
];

export function ThemeSelect() {
  const { theme, setTheme } = useTheme();
  const selectId = useId();

  return (
    <>
      <label htmlFor={selectId}>Theme</label>
      <select
        id={selectId}
        value={theme}
        onChange={(event) => {
          const option = THEME_OPTIONS.find(({ value }) => value === event.target.value);
          if (option) setTheme(option.value);
        }}
      >
        {THEME_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </>
  );
}
```

With Tailwind CSS v4 and `attribute="class"`, the default, declare the dark variant on the class:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

With Tailwind CSS v4 and `attribute="data-theme"`, declare the dark variant on the attribute instead:

```css
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
```

With plain CSS, set your custom properties under the class. With `attribute="data-theme"`, use the `[data-theme="dark"]` selector in place of `.dark`:

```css
:root {
  --background: white;
  --text: black;
}

.dark {
  --background: black;
  --text: white;
}
```
