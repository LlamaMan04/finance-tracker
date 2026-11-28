import type { AccountDto, CategoryDto, TransactionDto } from "../../api/contracts";

/** Renders a compact, text-equivalent recent activity list without financial calculations. */
export function RecentTransactions({
  accounts,
  categories,
  transactions,
}: {
  accounts: AccountDto[];
  categories: CategoryDto[];
  transactions: TransactionDto[];
}) {
  if (transactions.length === 0) return <p>No transactions have been recorded yet.</p>;

  return (
    <ul className="record-list">
      {transactions.slice(0, 5).map((transaction) => {
        const account = accounts.find((candidate) => candidate.id === transaction.accountId);
        const category = categories.find((candidate) => candidate.id === transaction.categoryId);
        return (
          <li key={transaction.id}>
            <span>
              {transaction.occurredOn} · {transaction.entryType} · {transaction.payee ?? "No payee"}
            </span>
            <span>
              {transaction.minorUnits} {transaction.currency} ·{" "}
              {account?.name ?? "Archived account"}
              {category ? ` · ${category.name}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
