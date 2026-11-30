/** Renders the destination for profile-level preferences that do not belong to finance records. */
export function SettingsScreen() {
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
        <p>Theme preferences will be available here.</p>
      </section>
    </section>
  );
}
