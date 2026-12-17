"use client";

import { useSyncExternalStore } from "react";
import { Segmented } from "@/components/ui/segmented";
import {
  applyTheme,
  getStoredThemePreference,
  subscribeThemePreference,
  type ThemePreference
} from "@/lib/ui/theme";

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" }
];

export function ThemeToggle({ className }: { className?: string }) {
  const pref = useSyncExternalStore<ThemePreference>(
    subscribeThemePreference,
    getStoredThemePreference,
    () => "system"
  );

  return (
    <Segmented
      label="Theme"
      value={pref}
      options={THEME_OPTIONS}
      onChange={(next) => applyTheme(next)}
      className={className}
    />
  );
}
