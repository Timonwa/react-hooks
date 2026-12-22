"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  readStorageItem,
  subscribeToStorageItem,
  writeStorageItem,
} from "../browser/web-storage.js";
import { useMediaQuery } from "./use-media-query.js";

const THEME_CHOICES = ["light", "dark", "system"] as const;

export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type ResolvedTheme = Exclude<ThemeChoice, "system">;
/** How the resolved theme is written to `<html>`: a `.dark` class or a `data-theme` attribute. */
export type ThemeAttribute = "class" | "data-theme";

export type UseThemeResult = {
  theme: ThemeChoice;
  resolvedTheme: ResolvedTheme;
  setTheme: (nextTheme: ThemeChoice) => void;
};

export type ThemeScriptProps = {
  /** localStorage key the choice persists under. Must match the provider's. */
  storageKey?: string;
  /** Theme used before a stored choice exists. Must match the provider's. */
  defaultTheme?: ThemeChoice;
  /** How the theme is written to `<html>`. Must match the provider's. */
  attribute?: ThemeAttribute;
  /** The page's CSP nonce, so a strict Content-Security-Policy lets the script run. */
  nonce?: string;
  /**
   * The choice, when you keep it yourself (a cookie, the user's account). Given,
   * localStorage is neither read nor written; `"system"` still follows the OS.
   */
  theme?: ThemeChoice;
};

export type ThemeProviderProps = ThemeScriptProps & {
  children: ReactNode;
  /** Called with every new choice, whether it's stored or controlled through `theme`. */
  onThemeChange?: (nextTheme: ThemeChoice) => void;
};

const ThemeContext = createContext<UseThemeResult | undefined>(undefined);

const PREFERS_DARK_QUERY = "(prefers-color-scheme: dark)";

// Choices storage refused (full or blocked), per key, held at module level so
// they survive a provider remount for the rest of the page's life.
const unsavedChoices = new Map<string, ThemeChoice>();

function isThemeChoice(value: unknown): value is ThemeChoice {
  return THEME_CHOICES.some((choice) => choice === value);
}

function applyTheme(resolvedTheme: ResolvedTheme, attribute: ThemeAttribute) {
  const root = document.documentElement;
  // Native UI — scrollbars, form controls, date pickers — follows color-scheme,
  // not our class, and stays light in dark mode without it.
  root.style.colorScheme = resolvedTheme;
  if (attribute === "data-theme") {
    root.setAttribute("data-theme", resolvedTheme);
    return;
  }
  root.classList.toggle("dark", resolvedTheme === "dark");
}

// JSON is valid JavaScript, but a "</script>" inside a string would still end
// the inline script early; escaping "<" (and the two line separators older
// engines reject) keeps any value inert.
function toInlineScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Inline pre-hydration script that applies the stored theme to `<html>` before
 * first paint. `<ThemeProvider>` renders it automatically; use this directly
 * only when the provider mounts too late to beat the first paint.
 *
 * Under a strict Content-Security-Policy, pass the page's `nonce`; a static
 * page with no per-request nonce can allow the script by its hash instead.
 */
export function ThemeScript({
  storageKey = "theme",
  defaultTheme = "system",
  attribute = "class",
  nonce,
  theme,
}: ThemeScriptProps) {
  // A serialized mirror of the provider's read and applyTheme — it must run
  // before React loads, so it can't share their function objects. A missing
  // matchMedia (old webviews) resolves "system" to light instead of throwing.
  const readStored = theme
    ? ""
    : `try{s=localStorage.getItem(${toInlineScriptJson(storageKey)})}catch(e){}`;
  const script = `(function(){try{var a=${toInlineScriptJson(attribute)},d=${toInlineScriptJson(theme ?? defaultTheme)};var s=null;${readStored}var t=s==="light"||s==="dark"||s==="system"?s:d;var r=t==="system"?(window.matchMedia&&matchMedia("${PREFERS_DARK_QUERY}").matches?"dark":"light"):t;var h=document.documentElement;h.style.colorScheme=r;if(a==="data-theme"){h.setAttribute("data-theme",r)}else if(r==="dark"){h.classList.add("dark")}}catch(e){}})();`;
  // biome-ignore lint/security/noDangerouslySetInnerHtml: the script inlines only JSON with "<" escaped
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: script }} />;
}

// Nothing to subscribe to: the answer changes once, between hydration and the next render.
const subscribeToHydration = () => () => {};

/**
 * Light, dark and system theme management for any React app, independent of
 * framework and CSS library. The user's choice persists in localStorage,
 * `"system"` follows the OS `prefers-color-scheme` live, and the resolved theme
 * is written to `<html>` as either a `.dark` class or a `data-theme` attribute;
 * your stylesheets key off whichever you pick:
 *
 * - Tailwind v4 manual dark mode: `@custom-variant dark (&:where(.dark, .dark *));`
 *   with `attribute="class"` (the default), or the `[data-theme=dark]` variant
 *   with `attribute="data-theme"`.
 * - Plain CSS or CSS variables: `.dark { --bg: … }` or `[data-theme="dark"] { … }`.
 *
 * `color-scheme` is set on `<html>` too, so native scrollbars and form controls
 * match. A choice made in another tab applies in this one.
 *
 * `<ThemeProvider>` renders `<ThemeScript>`, which applies the stored theme
 * before first paint, so server-rendered pages don't flash the wrong theme.
 * Add `suppressHydrationWarning` to `<html>` (the script changes it before
 * React hydrates), and pass `nonce` under a strict Content-Security-Policy.
 *
 * Pass `theme` and `onThemeChange` to keep the choice yourself, such as in a
 * cookie the server reads; localStorage is then left alone.
 *
 * @example
 * <ThemeProvider>{children}</ThemeProvider>
 */
export function ThemeProvider({
  children,
  storageKey = "theme",
  defaultTheme = "system",
  attribute = "class",
  nonce,
  theme: controlledTheme,
  onThemeChange,
}: ThemeProviderProps) {
  const onThemeChangeRef = useRef(onThemeChange);
  useEffect(() => {
    onThemeChangeRef.current = onThemeChange;
  });
  const isControlled = controlledTheme !== undefined;

  const subscribe = useCallback(
    (onChange: () => void) => subscribeToStorageItem("local", storageKey, onChange),
    [storageKey],
  );
  const getStoredChoice = useCallback((): ThemeChoice | null => {
    // The unsaved choice wins: storage still holds the value it refused to replace.
    const unsaved = unsavedChoices.get(storageKey);
    if (unsaved) return unsaved;
    const stored = readStorageItem("local", storageKey);
    return isThemeChoice(stored) ? stored : null;
  }, [storageKey]);
  const storedChoice = useSyncExternalStore(subscribe, getStoredChoice, () => null);

  const theme = controlledTheme ?? storedChoice ?? defaultTheme;
  const prefersDark = useMediaQuery(PREFERS_DARK_QUERY);
  const resolvedTheme: ResolvedTheme =
    theme === "system" ? (prefersDark ? "dark" : "light") : theme;

  // The hydration pass renders the server's guess; ThemeScript has already
  // applied the real theme, so leave <html> alone until the client values land.
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  useEffect(() => {
    if (isHydrated) applyTheme(resolvedTheme, attribute);
  }, [isHydrated, resolvedTheme, attribute]);

  const setTheme = useCallback(
    (nextTheme: ThemeChoice) => {
      if (!isControlled) {
        // Set before the write, which notifies readers synchronously.
        unsavedChoices.set(storageKey, nextTheme);
        if (writeStorageItem("local", storageKey, nextTheme))
          unsavedChoices.delete(storageKey);
      }
      onThemeChangeRef.current?.(nextTheme);
    },
    [storageKey, isControlled],
  );

  // Memoized, so consumers re-render when the theme changes, not on every provider render.
  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <ThemeScript
        storageKey={storageKey}
        defaultTheme={defaultTheme}
        attribute={attribute}
        nonce={nonce}
        theme={controlledTheme}
      />
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * The current theme choice, the theme it resolves to, and a setter. Throws
 * outside a `<ThemeProvider>`.
 *
 * @example
 * const { theme, resolvedTheme, setTheme } = useTheme();
 * <button type="button" onClick={() => setTheme("dark")}>Dark mode</button>
 */
export function useTheme(): UseThemeResult {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>");
  return context;
}
