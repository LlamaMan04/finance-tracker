import type { AccountBalanceDto, AccountDto } from "../../api/contracts";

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
        /** Makes the different credit-card balance meaning explicit to the user. */
        const balanceLabel = account.accountType === "credit_card" ? "Card balance" : "Balance";
        return (
          <li key={account.id}>
            <button className="account-card" onClick={() => onSelect(account.id)} type="button">
              <span className="account-card-name">{account.name}</span>
              <span className="account-card-meta">
                {account.accountType.replace("_", " ")} · {account.currency}
                {account.isArchived ? " · archived" : ""}
              </span>
              <span className="account-card-balance">
                {balanceLabel}: {balance?.balanceMinorUnits ?? "0"} {account.currency}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
