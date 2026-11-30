/** Identifies each focused screen available in the authenticated workspace. */
export type WorkspaceScreen =
  | "overview"
  | "transactions"
  | "budgets"
  | "accounts"
  | "categories"
  | "settings";

/** Supplies stable labels for the workspace's screen-level navigation. */
const navigationItems: Array<{ id: WorkspaceScreen; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "budgets", label: "Budgets" },
  { id: "accounts", label: "Accounts" },
  { id: "categories", label: "Categories" },
];

/** Defines sidebar navigation state controlled by the authenticated workspace. */
interface SidebarNavProps {
  activeScreen: WorkspaceScreen;
  isOpen: boolean;
  onScreenChange: (screen: WorkspaceScreen) => void;
}

/** Renders screen navigation as buttons rather than ARIA tabs because each item is an app view. */
export function SidebarNav({ activeScreen, isOpen, onScreenChange }: SidebarNavProps) {
  return (
    <nav
      aria-label="Finance workspace"
      className={isOpen ? "sidebar-nav sidebar-nav-open" : "sidebar-nav"}
      id="finance-workspace-navigation"
    >
      {navigationItems.map((item) => (
        <button
          aria-current={activeScreen === item.id ? "page" : undefined}
          className={activeScreen === item.id ? "nav-button nav-button-active" : "nav-button"}
          key={item.id}
          onClick={() => onScreenChange(item.id)}
          type="button"
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
