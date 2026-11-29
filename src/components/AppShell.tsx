import { useState, type ReactNode } from "react";
import { SidebarNav, type WorkspaceScreen } from "./SidebarNav";

/** Defines the protected application chrome displayed after a profile unlocks. */
interface AppShellProps {
  activeScreen: WorkspaceScreen;
  children: ReactNode;
  isWorking: boolean;
  onLock: () => void;
  onScreenChange: (screen: WorkspaceScreen) => void;
  onSwitchProfile: () => void;
  profileId: string;
}

/** Renders persistent profile controls and focused workspace navigation. */
export function AppShell({
  activeScreen,
  children,
  isWorking,
  onLock,
  onScreenChange,
  onSwitchProfile,
  profileId,
}: AppShellProps) {
  /** Controls the compact-screen navigation drawer without affecting desktop layout. */
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);

  /** Changes screens and closes the navigation drawer after a mobile selection. */
  function handleScreenChange(screen: WorkspaceScreen) {
    onScreenChange(screen);
    setIsNavigationOpen(false);
  }

  return (
    <section className="app-shell" aria-label="Protected finance workspace">
      <header className="app-shell-header">
        <div>
          <p className="eyebrow">Protected finance workspace</p>
          <h1>Finance Tracker</h1>
        </div>
        <div className="workspace-actions">
          <button
            aria-controls="finance-workspace-navigation"
            aria-expanded={isNavigationOpen}
            className="nav-toggle"
            onClick={() => setIsNavigationOpen((isOpen) => !isOpen)}
            type="button"
          >
            {isNavigationOpen ? "Hide navigation" : "Show navigation"}
          </button>
          <p className="active-profile">Profile: {profileId}</p>
          <button disabled={isWorking} onClick={onLock} type="button">
            Lock profile
          </button>
          <button
            className="secondary-button"
            disabled={isWorking}
            onClick={onSwitchProfile}
            type="button"
          >
            Switch profile
          </button>
        </div>
      </header>
      <div className="app-shell-body">
        <SidebarNav
          activeScreen={activeScreen}
          isOpen={isNavigationOpen}
          onScreenChange={handleScreenChange}
        />
        <main className="workspace-content">{children}</main>
      </div>
    </section>
  );
}
