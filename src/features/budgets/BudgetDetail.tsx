import { useState, type FormEvent, type ReactNode } from "react";
import type {
  BudgetAllocationDto,
  BudgetDto,
  BudgetSummaryDto,
  BudgetUpdateInput,
  CategoryDto,
  TransactionEditInput,
  TransactionDto,
} from "../../api/contracts";
import { TransactionAdjustmentForm } from "../accounts/AccountDetail";
import { AllocationManager } from "./AllocationManager";
import { BudgetPeriodSummary } from "./BudgetPeriodSummary";

/** Renders the selected budget's planning, results, and associated ledger activity. */
export function BudgetDetail({
  allocations,
  budget,
  categories,
  disabled,
  onAdjustTransaction,
  onArchive,
  onBack,
  onEdit,
  onNextPage,
  onPreviousPage,
  onRemoveAllocation,
  onReverseTransaction,
  onSubmitAllocation,
  onSubmitSummary,
  page,
  summary,
  totalCount,
  transactions,
}: {
  allocations: BudgetAllocationDto[];
  budget: BudgetDto;
  categories: CategoryDto[];
  disabled: boolean;
  onAdjustTransaction: (input: TransactionEditInput) => Promise<void>;
  onArchive: (budget: BudgetDto) => void;
  onBack: () => void;
  onEdit: (input: BudgetUpdateInput) => Promise<void>;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onRemoveAllocation: (allocation: BudgetAllocationDto) => void;
  onReverseTransaction: (transaction: TransactionDto) => void;
  onSubmitAllocation: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSummary: (event: FormEvent<HTMLFormElement>) => void;
  page: number;
  summary: BudgetSummaryDto | null;
  totalCount: number;
  transactions: TransactionDto[];
}) {
  /** Keeps the editable transaction local to its dedicated dialog. */
  const [transactionToAdjust, setTransactionToAdjust] = useState<TransactionDto | null>(null);
  /** Keeps budget metadata editing out of the detail layout. */
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const canAdjust = (transaction: TransactionDto) =>
    transaction.entryType === "income" || transaction.entryType === "expense";
  return (
    <section aria-labelledby="budget-detail-heading" className="screen-stack budget-detail-screen">
      <div className="screen-heading">
        <button
          aria-label="Back to budgets"
          className="icon-button secondary-button"
          onClick={onBack}
          title="Back to budgets"
          type="button"
        >
          ←
        </button>
        {!budget.isArchived && (
          <button
            aria-label="Edit budget"
            className="icon-button secondary-button"
            disabled={disabled}
            onClick={() => setIsEditingBudget(true)}
            title="Edit budget"
            type="button"
          >
            ✎
          </button>
        )}
      </div>
      <section className="content-card budget-detail">
        <div className="budget-detail-heading">
          <div>
            <p className="eyebrow">Budget</p>
            <h3 id="budget-detail-heading">{budget.name}</h3>
          </div>
          <p className="budget-card-meta">
            {budget.currency}
            {budget.isArchived ? " · archived" : " · active"}
          </p>
        </div>
        {!budget.isArchived && (
          <div className="budget-detail-actions">
            <button
              className="danger-button"
              disabled={disabled}
              onClick={() => onArchive(budget)}
              type="button"
            >
              Archive budget
            </button>
          </div>
        )}
        <hr className="account-section-divider" />
        <div className="budget-detail-grid">
          <AllocationManager
            allocations={allocations}
            budgets={[budget]}
            categories={categories}
            disabled={disabled}
            onRemove={onRemoveAllocation}
            onSubmit={onSubmitAllocation}
          />
          <BudgetPeriodSummary budgets={[budget]} onSubmit={onSubmitSummary} summary={summary} />
        </div>
        <hr className="account-section-divider" />
        <div className="account-transactions-heading">
          <h4>Transactions</h4>
          <p>Transactions associated with this budget.</p>
        </div>
        {transactions.length === 0 ? (
          <p>No transactions have been recorded for this budget.</p>
        ) : (
          <ul className="record-list account-transaction-list">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <div>
                  <strong>{transaction.amount.formattedAmount}</strong>
                  <span>
                    {transaction.occurredOn} · {transaction.entryType}
                    {transaction.payee ? ` · ${transaction.payee}` : ""}
                    {transaction.description ? ` · ${transaction.description}` : ""}
                  </span>
                </div>
                {canAdjust(transaction) && (
                  <button
                    aria-label="Edit transaction"
                    className="icon-button secondary-button"
                    disabled={disabled}
                    onClick={() => setTransactionToAdjust(transaction)}
                    title="Edit transaction"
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
      {isEditingBudget && (
        <Modal title="Edit budget" onClose={() => setIsEditingBudget(false)}>
          <BudgetEditForm
            budget={budget}
            disabled={disabled}
            onCancel={() => setIsEditingBudget(false)}
            onSubmit={async (input) => {
              await onEdit(input);
              setIsEditingBudget(false);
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

/** Provides the shared dialog treatment used by the account and budget workflows. */
function Modal({
  children,
  onClose,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-labelledby="budget-modal-heading"
        aria-modal="true"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <h3 id="budget-modal-heading">{title}</h3>
          <button
            aria-label={`Close ${title}`}
            className="secondary-button"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

/** Changes only the mutable budget name; its currency remains the ledger contract. */
function BudgetEditForm({
  budget,
  disabled,
  onCancel,
  onSubmit,
}: {
  budget: BudgetDto;
  disabled: boolean;
  onCancel: () => void;
  onSubmit: (input: BudgetUpdateInput) => Promise<void>;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void onSubmit({ id: budget.id, name: String(values.get("budgetName") ?? "") }).catch(
      () => undefined,
    );
  }
  return (
    <form className="compact-form" onSubmit={submit}>
      <label htmlFor="edit-budget-name">Name</label>
      <input
        defaultValue={budget.name}
        id="edit-budget-name"
        maxLength={100}
        name="budgetName"
        required
      />
      <p>Currency cannot be changed after budget creation.</p>
      <div className="record-actions">
        <button disabled={disabled}>Save budget</button>
        <button className="secondary-button" disabled={disabled} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
