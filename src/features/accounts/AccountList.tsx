import type { AccountDto } from "../../api/contracts";

/** Renders account management actions while preserving archived historical records. */
export function AccountList({
  accounts,
  disabled,
  onArchive,
  onEdit,
}: {
  accounts: AccountDto[];
  disabled: boolean;
  onArchive: (account: AccountDto) => void;
  onEdit: (account: AccountDto) => void;
}) {
  if (accounts.length === 0) return <p>No accounts yet.</p>;
  return (
    <ul className="record-list">
      {accounts.map((account) => (
        <li key={account.id}>
          <span>
            {account.name} · {account.accountType} · {account.currency} · opening{" "}
            {account.openingMinorUnits}
            {account.isArchived ? " · archived" : ""}
          </span>
          {!account.isArchived && (
            <span className="record-actions">
              <button
                className="secondary-button"
                disabled={disabled}
                onClick={() => onEdit(account)}
                type="button"
              >
                Edit
              </button>
              <button
                className="danger-button"
                disabled={disabled}
                onClick={() => onArchive(account)}
                type="button"
              >
                Archive
              </button>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
