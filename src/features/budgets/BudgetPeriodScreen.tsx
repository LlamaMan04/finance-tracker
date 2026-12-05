import { useState, type FormEvent } from "react";
import type {
  AccountDto,
  BudgetAllocationDto,
  BudgetDto,
  CategoryDto,
  TransactionDto,
} from "../../api/contracts";
import { Modal } from "../../components/Modal";
import { TransactionAdjustmentForm } from "../accounts/AccountDetail";
import { TransactionEntryForm } from "../transactions/TransactionEntryForm";

/** Shows one budget period's plans and the ledger entries that occurred inside it. */
export function BudgetPeriodScreen({
  accounts,
  allocations,
  budget,
  categories,
  disabled,
  onAddTransaction,
  onAdjustTransaction,
  onBack,
  onEditPeriod,
  onNextPage,
  onPreviousPage,
  onRemoveAllocation,
  onReverseTransaction,
  page,
  periodEndsOn,
  periodStartsOn,
  totalCount,
  transactions,
}: {
  accounts: AccountDto[];
  allocations: BudgetAllocationDto[];
  budget: BudgetDto;
  categories: CategoryDto[];
  disabled: boolean;
  onAddTransaction: (
    input: Record<string, string | import("../../api/contracts").TransactionAllocationInput[]>,
  ) => Promise<void>;
  onAdjustTransaction: (input: import("../../api/contracts").TransactionEditInput) => Promise<void>;
  onBack: () => void;
  onEditPeriod: (startsOn: string, endsOn: string) => Promise<void>;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onRemoveAllocation: (allocation: BudgetAllocationDto) => void;
  onReverseTransaction: (transaction: TransactionDto) => void;
  page: number;
  periodEndsOn: string;
  periodStartsOn: string;
  totalCount: number;
  transactions: TransactionDto[];
}) {
  const [showEditPeriod, setShowEditPeriod] = useState(false);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [transactionToAdjust, setTransactionToAdjust] = useState<TransactionDto | null>(null);
  const editable = !budget.isArchived;
  /** Saves the range shared by every allocation that defines this period. */
  function submitPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void onEditPeriod(String(values.get("startsOn")), String(values.get("endsOn"))).then(() =>
      setShowEditPeriod(false),
    );
  }
  return (
    <section className="screen-stack" aria-labelledby="budget-period-heading">
      <div className="screen-heading">
        <button
          aria-label="Back to budget"
          className="icon-button secondary-button"
          onClick={onBack}
          type="button"
        >
          ←
        </button>
        <div>
          <p className="eyebrow">Budget period</p>
          <h2 id="budget-period-heading">
            {periodStartsOn} to {periodEndsOn}
          </h2>
          <p>
            {budget.name} · {budget.currency}
          </p>
        </div>
        {editable && (
          <div className="record-actions">
            <button
              className="secondary-button"
              disabled={disabled}
              onClick={() => setShowEditPeriod(true)}
              type="button"
            >
              Edit period
            </button>
            <button disabled={disabled} onClick={() => setShowAddTransaction(true)} type="button">
              + Add transaction
            </button>
          </div>
        )}
      </div>
      <section className="content-card">
        <h3>Period plans</h3>
        {allocations.length === 0 ? (
          <p>No plans have been recorded for this period.</p>
        ) : (
          <ul className="record-list">
            {allocations.map((allocation) => (
              <li key={allocation.id}>
                <span>
                  {categories.find((category) => category.id === allocation.categoryId)?.name ??
                    "Unknown category"}{" "}
                  · {allocation.planned.formattedAmount}
                  {allocation.notes ? ` · ${allocation.notes}` : ""}
                </span>
                {editable && (
                  <button
                    className="danger-button"
                    disabled={disabled}
                    onClick={() => onRemoveAllocation(allocation)}
                    type="button"
                  >
                    Remove plan
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="content-card">
        <h3>Transactions</h3>
        <p>Transactions for this budget during this period.</p>
        {transactions.length === 0 ? (
          <p>No transactions have been recorded for this period.</p>
        ) : (
          <ul className="record-list account-transaction-list">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <div>
                  <strong>{transaction.amount.formattedAmount}</strong>
                  <span>
                    {transaction.occurredOn} · {transaction.entryType}
                    {transaction.payee ? ` · ${transaction.payee}` : ""}
                  </span>
                </div>
                {editable &&
                  (transaction.entryType === "income" || transaction.entryType === "expense") && (
                    <button
                      aria-label="Edit transaction"
                      className="icon-button secondary-button"
                      disabled={disabled}
                      onClick={() => setTransactionToAdjust(transaction)}
                      type="button"
                    >
                      ✎
                    </button>
                  )}
              </li>
            ))}
          </ul>
        )}
        <div className="record-actions">
          <button
            className="secondary-button"
            disabled={disabled || page === 0}
            onClick={onPreviousPage}
            type="button"
          >
            Previous page
          </button>
          <button
            className="secondary-button"
            disabled={disabled || (page + 1) * 20 >= totalCount}
            onClick={onNextPage}
            type="button"
          >
            Next page
          </button>
        </div>
      </section>
      {showEditPeriod && (
        <Modal title="Edit budget period" onClose={() => setShowEditPeriod(false)}>
          <form className="compact-form" onSubmit={submitPeriod}>
            <p>
              Changing dates moves every plan in this period; transactions remain on their recorded
              dates.
            </p>
            <label htmlFor="period-start">Period starts</label>
            <input
              defaultValue={periodStartsOn}
              id="period-start"
              name="startsOn"
              required
              type="date"
            />
            <label htmlFor="period-end">Period ends</label>
            <input defaultValue={periodEndsOn} id="period-end" name="endsOn" required type="date" />
            <button disabled={disabled}>Save period</button>
          </form>
        </Modal>
      )}
      {showAddTransaction && (
        <Modal title="Add budget transaction" onClose={() => setShowAddTransaction(false)}>
          <TransactionEntryForm
            accounts={accounts}
            budgets={[budget]}
            categories={categories}
            disabled={disabled}
            onSubmit={async (input) => {
              await onAddTransaction({ ...input, budgetId: budget.id });
              setShowAddTransaction(false);
            }}
          />
        </Modal>
      )}
      {transactionToAdjust && (
        <Modal title="Edit transaction" onClose={() => setTransactionToAdjust(null)}>
          <TransactionAdjustmentForm
            categories={categories}
            disabled={disabled}
            onCancel={() => setTransactionToAdjust(null)}
            onReverse={() => onReverseTransaction(transactionToAdjust)}
            onSubmit={async (input) => {
              await onAdjustTransaction(input);
              setTransactionToAdjust(null);
            }}
            transaction={transactionToAdjust}
          />
        </Modal>
      )}
    </section>
  );
}
