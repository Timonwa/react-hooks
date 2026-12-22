---
"@timonwa/react-hooks": minor
---

`ThemeProvider` takes an optional `theme` and `onThemeChange`, so you can keep the choice yourself, such as in a cookie the server reads. With `theme` set, the provider leaves localStorage alone, and `ThemeScript` applies that theme before the first paint without reading storage. `onThemeChange` also fires for stored choices. A choice storage refused to save now survives the provider remounting, for the rest of the page's life. `ThemeScript` resolves `"system"` to light where the browser has no `matchMedia`, where it used to apply nothing. See the [ThemeProvider docs](https://github.com/Timonwa/react-hooks/blob/main/docs/theming/theme-provider.md).
