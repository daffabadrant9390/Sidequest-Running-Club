export const THEME_STORAGE_KEY = "sidequest-theme";
export const THEME_CHANGE_EVENT = "sidequest-theme-change";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

/** The order the toggle goes through when it is pressed. */
const THEME_PREFERENCE_ORDER: readonly ThemePreference[] = ["system", "light", "dark"];

export function parseThemePreference(storedValue: string | null): ThemePreference {
  return storedValue === "light" || storedValue === "dark" ? storedValue : "system";
}

export function getNextThemePreference(current: ThemePreference): ThemePreference {
  const nextIndex = (THEME_PREFERENCE_ORDER.indexOf(current) + 1) % THEME_PREFERENCE_ORDER.length;
  return THEME_PREFERENCE_ORDER[nextIndex] ?? "system";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

/** The saved choice. Browsers that block storage (private mode, strict settings) get "system". */
export function readStoredThemePreference(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/** Puts the theme on the page: the colors come from the data-theme attribute on <html>. */
export function applyThemePreference(preference: ThemePreference): void {
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = resolveTheme(preference, systemPrefersDark);
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

/** Saves the choice, shows it and tells every toggle on the page. */
export function saveThemePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    }
  } catch {
    // The theme still changes for this visit; it just is not remembered.
  }
  applyThemePreference(preference);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/**
 * Runs in the <head> before the page is drawn, so there is no flash of the wrong theme.
 * It also follows the device while the choice is "system".
 */
export function buildThemeInitScript(): string {
  return `(function(){try{
var key=${JSON.stringify(THEME_STORAGE_KEY)};
var media=window.matchMedia("(prefers-color-scheme: dark)");
function apply(){
var saved=window.localStorage.getItem(key);
var dark=saved==="dark"||(saved!=="light"&&media.matches);
var root=document.documentElement;
root.dataset.theme=dark?"dark":"light";
root.style.colorScheme=dark?"dark":"light";
}
apply();
media.addEventListener("change",apply);
}catch(error){}})();`;
}
