// The public surface — one folder per README group, explicit exports in each barrel.
export {
  type CookieConsentAdapter,
  createVanillaCookieConsentAdapter,
  PageTitleProvider,
  type PageTitleProviderProps,
  type UseCookieConsentResult,
  type UsePageTitleResult,
  type UseStoredStateOptions,
  type UseStoredStateResult,
  type UseVisibilityChangeOptions,
  useBeforeUnload,
  useCanShareNatively,
  useCookieConsent,
  useIsClient,
  usePageTitle,
  useStoredState,
  useVisibilityChange,
} from "./browser/index.js";
export {
  type UseCopyFeedbackResult,
  useCopyFeedback,
  useObjectUrl,
  useObjectUrlMap,
} from "./files/index.js";
export {
  type ElementRefObject,
  type UseFormErrorScrollOptions,
  type UseFormErrorScrollResult,
  type UseScrollIntoViewOptions,
  type UseScrollIntoViewResult,
  useFormErrorScroll,
  useScrollIntoView,
} from "./forms/index.js";
export {
  type UseClickOutsideOptions,
  type UseEscapeKeyOptions,
  type UseModalOverlayOptions,
  type UseMountTransitionOptions,
  type UseMountTransitionResult,
  type UseReturnFocusOptions,
  useClickOutside,
  useEscapeKey,
  useModalOverlay,
  useMountTransition,
  useReturnFocus,
} from "./overlays/index.js";
export {
  type ResolvedTheme,
  type ThemeAttribute,
  type ThemeChoice,
  ThemeProvider,
  type ThemeProviderProps,
  ThemeScript,
  type ThemeScriptProps,
  type UseThemeResult,
  useMediaQuery,
  usePrefersReducedMotion,
  useTheme,
} from "./theming/index.js";
export {
  type UseCountdownResult,
  type UsePollWhileVisibleOptions,
  useCountdown,
  useDebouncedValue,
  usePollWhileVisible,
  useTimeout,
} from "./timing/index.js";
export {
  type InViewState,
  type UseActiveSectionOptions,
  type UseInViewOptions,
  type UseInViewResult,
  useActiveSection,
  useInView,
} from "./viewport/index.js";
