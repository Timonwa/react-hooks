---
"@timonwa/react-hooks": minor
---

`ThemeProvider` and `useTheme` fixes and new type names:

- `resolvedTheme` is right from the first render. With `defaultTheme="dark"` it used to read `"light"` until the page had mounted.
- `ThemeScript` escapes `<` in `storageKey`, so a storage key can't close the inline `<script>` early.
- **Renamed**: the theme types drop their `Type` suffix. Replace `ThemeChoiceType`, `ResolvedThemeType` and `ThemeAttributeType` with `ThemeChoice`, `ResolvedTheme` and `ThemeAttribute`.
- `ThemeProviderProps`, `ThemeScriptProps` and `UseThemeResult` are exported.

See the [ThemeProvider, useTheme and ThemeScript docs](https://github.com/Timonwa/react-hooks/blob/main/docs/theming/theme-provider.md).
