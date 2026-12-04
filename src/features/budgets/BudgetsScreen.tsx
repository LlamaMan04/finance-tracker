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
import { BudgetDetail } from "./BudgetDetail";
import { BudgetForm } from "./BudgetForm";
import { BudgetList } from "./BudgetList";

/** Routes between the list-first budget screen and the selected budget detail screen. */
export function BudgetsScreen({
  allocations,
  budgets,
  categories,
  disabled,
  onAdjustTransaction,
  onArchive,
  onBack,
  onEdit,
  onNextTransactionPage,
  onPreviousTransactionPage,
  onRemoveAllocation,
  onReverseTransaction,
  onSelectBudget,
  onSubmitAllocation,
  onSubmitBudget,
  onSubmitSummary,
  selectedBudgetId,
  summary,
  transactionPage,
  transactionTotalCount,
  transactions,
}: {
  allocations: BudgetAllocationDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onAdjustTransaction: (input: TransactionEditInput) => Promise<void>;
  onArchive: (budget: BudgetDto) => void;
  onBack: () => void;
  onEdit: (input: BudgetUpdateInput) => Promise<void>;
  onNextTransactionPage: () => void;
  onPreviousTransactionPage: () => void;
  onRemoveAllocation: (allocation: BudgetAllocationDto) => void;
  onReverseTransaction: (transaction: TransactionDto) => void;
  onSelectBudget: (budgetId: string) => void;
  onSubmitAllocation: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitBudget: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSummary: (event: FormEvent<HTMLFormElement>) => void;
  selectedBudgetId: string | null;
  summary: BudgetSummaryDto | null;
  transactionPage: number;
  transactionTotalCount: number;
  transactions: TransactionDto[];
}) {
  /** Keeps budget creation in a dialog so the default workflow remains list-first. */
  const [isCreatingBudget, setIsCreatingBudget] = useState(false);
  /** Resolves the selected budget only while its detail workflow is active. */
  const selectedBudget = budgets.find((budget) => budget.id === selectedBudgetId) ?? null;
  if (selectedBudget)
    return (
      <BudgetDetail
        allocations={allocations.filter((allocation) => allocation.budgetId === selectedBudget.id)}
        budget={selectedBudget}
        categories={categories}
        disabled={disabled}
        onAdjustTransaction={onAdjustTransaction}
        onArchive={onArchive}
        onBack={onBack}
        onEdit={onEdit}
        onNextPage={onNextTransactionPage}
        onPreviousPage={onPreviousTransactionPage}
        onRemoveAllocation={onRemoveAllocation}
        onReverseTransaction={onReverseTransaction}
        onSubmitAllocation={onSubmitAllocation}
        onSubmitSummary={onSubmitSummary}
        page={transactionPage}
        summary={summary?.budgetId === selectedBudget.id ? summary : null}
        totalCount={transactionTotalCount}
        transactions={transactions}
      />
    );
  return (
    <section aria-labelledby="budgets-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Planning</p>
          <h2 id="budgets-heading">Budgets</h2>
          <p>Select a budget to plan a period, review its status, and inspect its transactions.</p>
        </div>
        <button
          aria-label="Add budget"
          className="icon-button"
          disabled={disabled}
          onClick={() => setIsCreatingBudget(true)}
          title="Add budget"
          type="button"
        >
          +
        </button>
      </div>
      <section aria-labelledby="budget-list-heading" className="content-card">
        <h3 id="budget-list-heading">Your budgets</h3>
        <BudgetList budgets={budgets} onSelect={onSelectBudget} />
      </section>
      {isCreatingBudget && (
        <Modal title="Add budget" onClose={() => setIsCreatingBudget(false)}>
          <BudgetForm
            disabled={disabled}
            onSubmit={(event) => {
              onSubmitBudget(event);
              setIsCreatingBudget(false);
            }}
          />
        </Modal>
      )}
    </section>
  );
}

/** Provides the budget-creation dialog shell without keeping sensitive data in global state. */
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
        aria-labelledby="budgets-modal-heading"
        aria-modal="true"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <h3 id="budgets-modal-heading">{title}</h3>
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
