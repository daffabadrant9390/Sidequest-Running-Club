"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether a CSS media query matches, such as "(min-width: 768px)". It is null while the page is
 * rendered on the server, because the server does not know the screen. Code that must not differ
 * between server and browser can wait for a real answer.
 */
export function useMediaQuery(query: string): boolean | null {
  return useSyncExternalStore(
    (notifyChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", notifyChange);
      return () => mediaQueryList.removeEventListener("change", notifyChange);
    },
    () => window.matchMedia(query).matches,
    () => null,
  );
}
