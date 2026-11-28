import { useState, type FormEvent } from "react";
import type {
  AccountDto,
  CategoryDto,
  TransactionDto,
  TransactionHistoryInput,
} from "../../api/contracts";

/** Renders filters, ledger history, and immutable reversal actions. */
export function HistoryPanel({
  accounts,
  categories,
  disabled,
  onFilter,
  onNextPage,
  onPreviousPage,
  onReverse,
  request,
  totalCount,
  transactions,
}: {
  accounts: AccountDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onFilter: (request: TransactionHistoryInput) => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onReverse: (transaction: TransactionDto) => void;
  request: TransactionHistoryInput;
  totalCount: number;
  transactions: TransactionDto[];
}) {
  const [search, setSearch] = useState(request.search ?? "");
  /** Preserves filter state in the UI while Rust handles querying, ordering, and pagination. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onFilter({
      startsOn: String(values.get("historyStartsOn") ?? "") || null,
      endsOn: String(values.get("historyEndsOn") ?? "") || null,
      accountId: String(values.get("historyAccountId") ?? "") || null,
      categoryId: String(values.get("historyCategoryId") ?? "") || null,
      entryType:
        (String(values.get("historyEntryType") ?? "") as TransactionHistoryInput["entryType"]) ||
        null,
      search: search || null,
      page: 0,
      pageSize: request.pageSize,
    });
  }
  return (
    <section className="content-card" aria-labelledby="history-heading">
      <h3 id="history-heading">Transaction history</h3>
      <form className="filter-grid" onSubmit={submit}>
        <label htmlFor="history-starts-on">
          From date
          <input
            defaultValue={request.startsOn ?? ""}
            id="history-starts-on"
            name="historyStartsOn"
            type="date"
          />
        </label>
        <label htmlFor="history-ends-on">
          To date
          <input
            defaultValue={request.endsOn ?? ""}
            id="history-ends-on"
            name="historyEndsOn"
            type="date"
          />
        </label>
        <label htmlFor="history-account">
          Account
          <select
            defaultValue={request.accountId ?? ""}
            id="history-account"
            name="historyAccountId"
          >
            <option value="">All accounts</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="history-category">
          Category
          <select
            defaultValue={request.categoryId ?? ""}
            id="history-category"
            name="historyCategoryId"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="history-entry-type">
          Type
          <select
            defaultValue={request.entryType ?? ""}
            id="history-entry-type"
            name="historyEntryType"
          >
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
            <option value="correction">Correction</option>
          </select>
        </label>
        <label htmlFor="history-search">
          Search
          <input
            id="history-search"
            maxLength={200}
            onChange={(event) => setSearch(event.currentTarget.value)}
            value={search}
          />
        </label>
        <button disabled={disabled}>Apply filters</button>
      </form>
      <p aria-live="polite">
        {totalCount} matching transaction{totalCount === 1 ? "" : "s"}.
      </p>
      {transactions.length === 0 ? (
        <p>No transactions match these filters.</p>
      ) : (
        <ul className="record-list">
          {transactions.map((transaction) => {
            const account = accounts.find((candidate) => candidate.id === transaction.accountId);
            const category = categories.find(
              (candidate) => candidate.id === transaction.categoryId,
            );
            return (
              <li key={transaction.id}>
                <span>
                  {transaction.occurredOn} · {transaction.entryType} · {transaction.minorUnits}{" "}
                  {transaction.currency} · {account?.name ?? "Archived or unknown account"}
                  {category ? ` · ${category.name}` : ""}
                  {transaction.payee ? ` · ${transaction.payee}` : ""}
                  {transaction.allocations.length > 0
                    ? ` · ${transaction.allocations.length} split categories`
                    : ""}
                </span>
                {(transaction.entryType === "income" || transaction.entryType === "expense") && (
                  <button
                    className="danger-button"
                    disabled={disabled}
                    onClick={() => onReverse(transaction)}
                    type="button"
                  >
                    Reverse
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="record-actions">
        <button
          className="secondary-button"
          disabled={disabled || request.page === 0}
          onClick={onPreviousPage}
          type="button"
        >
          Previous page
        </button>
        <button
          className="secondary-button"
          disabled={disabled || (request.page + 1) * request.pageSize >= totalCount}
          onClick={onNextPage}
          type="button"
        >
          Next page
        </button>
      </div>
    </section>
  );
}
