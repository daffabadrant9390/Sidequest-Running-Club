import { useSyncExternalStore } from "react";

import {
  readStoredThemePreference,
  saveThemePreference,
  THEME_CHANGE_EVENT,
  type ThemePreference,
} from "./theme-preference";

function subscribeToThemeChanges(onChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The saved theme choice and a way to change it. The server always renders "system". */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const preference = useSyncExternalStore(
    subscribeToThemeChanges,
    readStoredThemePreference,
    () => "system" as const,
  );
  return [preference, saveThemePreference];
}
