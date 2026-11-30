import { useEffect, useRef, useState } from "react";

/** Defines the session and navigation actions grouped under the active profile. */
interface ProfileMenuProps {
  isWorking: boolean;
  onLock: () => void;
  onOpenSettings: () => void;
  onSwitchProfile: () => void;
  profileId: string;
}

/** Renders the active profile as a compact, keyboard-accessible action menu. */
export function ProfileMenu({
  isWorking,
  onLock,
  onOpenSettings,
  onSwitchProfile,
  profileId,
}: ProfileMenuProps) {
  /** Tracks whether the menu's actions are available to the user. */
  const [isOpen, setIsOpen] = useState(false);
  /** Owns the menu boundary so outside interactions can dismiss it. */
  const menuRef = useRef<HTMLDivElement>(null);
  /** Uses the first visible character to avoid displaying more profile data than necessary. */
  const profileInitial = profileId.trim().charAt(0).toLocaleUpperCase() || "?";

  useEffect(() => {
    /** Closes the menu when interaction moves outside the profile control. */
    function closeOnOutsidePointerDown(event: PointerEvent) {
      if (menuRef.current !== null && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    /** Keeps the menu dismissible without requiring a pointer device. */
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePointerDown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  /** Runs a menu action only after hiding the no-longer-relevant action list. */
  function runMenuAction(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        aria-controls="profile-menu-actions"
        aria-expanded={isOpen}
        aria-label={`Open profile menu for ${profileId}`}
        className="profile-menu-trigger"
        disabled={isWorking}
        onClick={() => setIsOpen((menuIsOpen) => !menuIsOpen)}
        type="button"
      >
        <span aria-hidden="true" className="profile-avatar">
          {profileInitial}
        </span>
      </button>
      {isOpen && (
        <div
          aria-label={`${profileId} profile actions`}
          className="profile-menu-panel"
          id="profile-menu-actions"
        >
          <p className="profile-menu-identity">{profileId}</p>
          <button onClick={() => runMenuAction(onOpenSettings)} type="button">
            Settings
          </button>
          <button onClick={() => runMenuAction(onLock)} type="button">
            Lock profile
          </button>
          <button onClick={() => runMenuAction(onSwitchProfile)} type="button">
            Switch profile
          </button>
        </div>
      )}
    </div>
  );
}
