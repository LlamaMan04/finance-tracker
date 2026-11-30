import { useState, type ReactNode } from "react";
import { ProfileMenu } from "./ProfileMenu";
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
  /** Starts navigation open on larger screens and collapsed on compact screens. */
  const [isNavigationOpen, setIsNavigationOpen] = useState(
    () => window.matchMedia("(min-width: 48.0625rem)").matches,
  );

  /** Changes screens and closes navigation only after a compact-screen selection. */
  function handleScreenChange(screen: WorkspaceScreen) {
    onScreenChange(screen);
    if (window.matchMedia("(max-width: 48rem)").matches) {
      setIsNavigationOpen(false);
    }
  }

  return (
    <section className="app-shell" aria-label="Protected finance workspace">
      <header className="app-shell-header">
        <div className="workspace-brand">
          <button
            aria-controls="finance-workspace-navigation"
            aria-expanded={isNavigationOpen}
            aria-label={isNavigationOpen ? "Hide navigation" : "Show navigation"}
            className="nav-toggle"
            onClick={() => setIsNavigationOpen((isOpen) => !isOpen)}
            type="button"
          >
            <span aria-hidden="true" className="hamburger-icon">
              <span />
              <span />
              <span />
            </span>
          </button>
          <div>
            <p className="eyebrow">Protected finance workspace</p>
            <h1>Finance Tracker</h1>
          </div>
        </div>
        <div className="workspace-actions">
          <ProfileMenu
            isWorking={isWorking}
            onLock={onLock}
            onOpenSettings={() => handleScreenChange("settings")}
            onSwitchProfile={onSwitchProfile}
            profileId={profileId}
          />
        </div>
      </header>
      <div
        className={
          isNavigationOpen ? "app-shell-body" : "app-shell-body app-shell-body-sidebar-hidden"
        }
      >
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
