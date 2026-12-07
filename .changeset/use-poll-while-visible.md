---
"@timonwa/react-hooks": minor
---

`usePollWhileVisible` no longer polls in a background tab when `enabled` turns true while the tab is hidden. It waits until the tab is visible, as it always did otherwise.

**Renamed**: the `tickOnVisible` option is now `shouldTickOnVisible`; rename it where you pass it. The options type is exported as `UsePollWhileVisibleOptions`.

See the [usePollWhileVisible docs](https://github.com/Timonwa/react-hooks/blob/main/docs/timing/use-poll-while-visible.md).
