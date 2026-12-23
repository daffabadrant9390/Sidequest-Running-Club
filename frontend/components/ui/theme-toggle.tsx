"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import { joinClassNames } from "@/lib/class-names";
import { getNextThemePreference, type ThemePreference } from "@/lib/theme/theme-preference";
import { useThemePreference } from "@/lib/theme/use-theme-preference";

const THEME_DETAILS: Record<ThemePreference, { label: string; Icon: LucideIcon }> = {
  system: { label: "System", Icon: Monitor },
  light: { label: "Light", Icon: Sun },
  dark: { label: "Dark", Icon: Moon },
};

interface ThemeToggleProps {
  /** Gives the button its size and shape, because the menus and the header need different ones. */
  className?: string;
  /** Shows "Theme: System" next to the icon, for menus. Without it only the icon shows. */
  showLabel?: boolean;
}

/** One button that goes through System, Light and Dark. The choice is kept in this browser. */
export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const [preference, saveChoice] = useThemePreference();
  const nextPreference = getNextThemePreference(preference);
  const { label, Icon } = THEME_DETAILS[preference];
  const nextLabel = THEME_DETAILS[nextPreference].label;

  return (
    <button
      type="button"
      onClick={() => saveChoice(nextPreference)}
      aria-label={`Theme: ${label}. Switch to ${nextLabel}.`}
      title={`Theme: ${label}. Switch to ${nextLabel}.`}
      className={joinClassNames(
        "inline-flex cursor-pointer items-center justify-center gap-3 text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5" />
      {showLabel ? <span>Theme: {label}</span> : null}
    </button>
  );
}
