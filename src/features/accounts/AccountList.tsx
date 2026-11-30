import type { AccountBalanceDto, AccountDto } from "../../api/contracts";
import { balanceTone, formatAccountType, formatMinorCurrency } from "./formatMoney";

/** Renders the list-first Accounts landing screen. */
export function AccountList({
  accounts,
  balances,
  onSelect,
}: {
  accounts: AccountDto[];
  balances: AccountBalanceDto[];
  onSelect: (accountId: string) => void;
}) {
  if (accounts.length === 0) return <p>No accounts yet. Add one to start tracking balances.</p>;
  return (
    <ul className="account-list">
      {accounts.map((account) => {
        /** Finds the protected backend total without recomputing financial data in React. */
        const balance = balances.find((candidate) => candidate.accountId === account.id);
        /** Keeps the Rust-derived amount exact while applying localized display formatting. */
        const balanceMinorUnits = balance?.balanceMinorUnits ?? "0";
        return (
          <li key={account.id}>
            <button className="account-card" onClick={() => onSelect(account.id)} type="button">
              <span className="account-card-copy">
                <span className="account-card-name">{account.name}</span>
                <span className="account-card-meta">
                  {formatAccountType(account.accountType)} · {account.currency}
                  {account.isArchived ? " · archived" : ""}
                </span>
              </span>
              <span className={`account-card-balance money-${balanceTone(balanceMinorUnits)}`}>
                {formatMinorCurrency(balanceMinorUnits, account.currency)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
