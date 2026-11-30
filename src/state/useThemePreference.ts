import { useEffect, useState } from "react";

/** Lists the reviewed presentation presets available to an unlocked profile. */
export type ThemePreset = "system" | "light" | "dark";

/** Restricts persisted values to the supported presentation presets. */
const themePresets: readonly ThemePreset[] = ["system", "light", "dark"];

/** Creates a stable, profile-scoped key without placing preference data in protected finance storage. */
function storageKeyFor(profileId: string): string {
  return `finance-tracker:theme:${profileId}`;
}

/** Reads one persisted non-sensitive preference and safely falls back to the system appearance. */
function readThemePreset(profileId: string): ThemePreset {
  try {
    /** Holds the untrusted browser-storage value for this selected profile. */
    const storedPreset = window.localStorage.getItem(storageKeyFor(profileId));
    return themePresets.includes(storedPreset as ThemePreset)
      ? (storedPreset as ThemePreset)
      : "system";
  } catch {
    return "system";
  }
}

/** Owns an unlocked profile's non-sensitive appearance preference and document-level theme marker. */
export function useThemePreference(profileId: string) {
  /** Associates the in-memory selection with the profile that owns it. */
  const [themeState, setThemeState] = useState(() => ({
    profileId,
    preset: readThemePreset(profileId),
  }));
  /** Resolves a newly selected profile's stored setting before any persistence effect can run. */
  const themePreset =
    themeState.profileId === profileId ? themeState.preset : readThemePreset(profileId);

  /** Changes only the active profile's in-memory appearance selection. */
  function setThemePreset(preset: ThemePreset) {
    setThemeState({ profileId, preset });
  }

  useEffect(() => {
    /** Marks the document so CSS can select the requested palette without application data access. */
    document.documentElement.dataset.theme = themePreset;
    try {
      window.localStorage.setItem(storageKeyFor(profileId), themePreset);
    } catch {
      // Storage can be unavailable in restricted WebViews; the in-memory selection remains usable.
    }

    return () => {
      /** Restores the system palette when no authenticated workspace owns this document setting. */
      delete document.documentElement.dataset.theme;
    };
  }, [profileId, themePreset]);

  return { themePreset, setThemePreset };
}
