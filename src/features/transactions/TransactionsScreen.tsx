import type { FormEvent } from "react";
import type {
  AccountDto,
  BudgetDto,
  CategoryDto,
  TransactionAllocationInput,
  TransactionDto,
  TransactionHistoryInput,
} from "../../api/contracts";
import { HistoryPanel } from "./HistoryPanel";
import { TransactionEntryForm } from "./TransactionEntryForm";
import { TransferForm } from "./TransferForm";

/** Combines immutable ledger entry, transfers, and searchable effective transaction history. */
export function TransactionsScreen({
  accounts,
  budgets,
  categories,
  disabled,
  lastRecordedMessage,
  onCreateTransaction,
  onFilterHistory,
  onNextPage,
  onPreviousPage,
  onReverse,
  onSubmitTransfer,
  request,
  totalCount,
  transactions,
}: {
  accounts: AccountDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  lastRecordedMessage: string | null;
  onCreateTransaction: (
    input: Record<string, string | TransactionAllocationInput[]>,
  ) => Promise<void>;
  onFilterHistory: (request: TransactionHistoryInput) => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onReverse: (transaction: TransactionDto) => void;
  onSubmitTransfer: (event: FormEvent<HTMLFormElement>) => void;
  request: TransactionHistoryInput;
  totalCount: number;
  transactions: TransactionDto[];
}) {
  return (
    <section aria-labelledby="transactions-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Ledger</p>
          <h2 id="transactions-heading">Transactions</h2>
          <p>
            Record immutable income, expenses, and account transfers, then review the protected
            ledger.
          </p>
        </div>
      </div>
      {lastRecordedMessage && (
        <p className="success-notice" aria-live="polite">
          {lastRecordedMessage}
        </p>
      )}
      <div className="screen-grid">
        <TransactionEntryForm
          accounts={accounts}
          budgets={budgets}
          categories={categories}
          disabled={disabled}
          onSubmit={onCreateTransaction}
        />
        <TransferForm accounts={accounts} disabled={disabled} onSubmit={onSubmitTransfer} />
      </div>
      <HistoryPanel
        accounts={accounts}
        categories={categories}
        disabled={disabled}
        onFilter={onFilterHistory}
        onNextPage={onNextPage}
        onPreviousPage={onPreviousPage}
        onReverse={onReverse}
        request={request}
        totalCount={totalCount}
        transactions={transactions}
      />
    </section>
  );
}
