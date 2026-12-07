// The public surface — one folder per README group, explicit exports in each barrel.
export {
  type CookieConsentAdapter,
  createVanillaCookieConsentAdapter,
  PageTitleProvider,
  useBeforeUnload,
  useCanShareNatively,
  useCookieConsent,
  useIsClient,
  usePageTitle,
  useStoredState,
  useVisibilityChange,
} from "./browser/index.js";
export {
  useCopyFeedback,
  useObjectUrl,
  useObjectUrlMap,
} from "./files/index.js";
export {
  type UseFormErrorScrollOptions,
  type UseScrollIntoViewOptions,
  useFormErrorScroll,
  useScrollIntoView,
} from "./forms/index.js";
export {
  useClickOutside,
  useEscapeKey,
  useMountTransition,
  useOverlayDismiss,
  useReturnFocus,
} from "./overlays/index.js";
export {
  type ResolvedThemeType,
  type ThemeAttributeType,
  type ThemeChoiceType,
  ThemeProvider,
  ThemeScript,
  useMediaQuery,
  usePrefersReducedMotion,
  useTheme,
} from "./theming/index.js";
export {
  useCountdown,
  useDebouncedValue,
  usePollWhileVisible,
  useTimeout,
} from "./timing/index.js";
export {
  type InViewState,
  type UseInViewOptions,
  useActiveSection,
  useInView,
} from "./viewport/index.js";
