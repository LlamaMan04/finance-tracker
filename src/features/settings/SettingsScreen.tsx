import type { ThemePreset } from "../../state/useThemePreference";

/** Defines the non-sensitive appearance preference controlled by the settings screen. */
interface SettingsScreenProps {
  themePreset: ThemePreset;
  onThemePresetChange: (themePreset: ThemePreset) => void;
}

/** Renders the destination for profile-level preferences that do not belong to finance records. */
export function SettingsScreen({ themePreset, onThemePresetChange }: SettingsScreenProps) {
  return (
    <section aria-labelledby="settings-heading" className="screen-stack">
      <header className="screen-heading">
        <div>
          <h2 id="settings-heading">Settings</h2>
          <p>Manage preferences for this finance workspace.</p>
        </div>
      </header>
      <section className="content-card" aria-labelledby="appearance-heading">
        <h3 id="appearance-heading">Appearance</h3>
        <p>Choose the color palette used while this profile is unlocked on this device.</p>
        <label className="theme-selector" htmlFor="theme-preset">
          Theme
          <select
            aria-describedby="theme-preset-help"
            id="theme-preset"
            onChange={(event) => onThemePresetChange(event.currentTarget.value as ThemePreset)}
            value={themePreset}
          >
            <option value="system">System default</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <p className="theme-selector-help" id="theme-preset-help">
          System default follows your device. Light and Dark use blue-tinted palettes.
        </p>
      </section>
    </section>
  );
}
