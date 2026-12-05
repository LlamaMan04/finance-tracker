import { useMemo, useState, type FormEvent } from "react";
import type {
  BudgetAllocationDto,
  BudgetDto,
  BudgetSummaryDto,
  BudgetUpdateInput,
  CategoryDto,
  TransactionDto,
} from "../../api/contracts";
import { Modal } from "../../components/Modal";
import { BudgetPeriodSummary } from "./BudgetPeriodSummary";

/** Displays budget periods first, with planning changes isolated in dialogs. */
export function BudgetDetail({
  allocations,
  budget,
  categories,
  disabled,
  onArchive,
  onBack,
  onEdit,
  onOpenPeriod,
  onSubmitAllocation,
  onSubmitSummary,
  onUnarchive,
  summary,
  transactions,
}: {
  allocations: BudgetAllocationDto[];
  budget: BudgetDto;
  categories: CategoryDto[];
  disabled: boolean;
  onArchive: (budget: BudgetDto) => void;
  onBack: () => void;
  onEdit: (input: BudgetUpdateInput) => Promise<void>;
  onOpenPeriod: (startsOn: string, endsOn: string) => void;
  onSubmitAllocation: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSummary: (event: FormEvent<HTMLFormElement>) => void;
  onUnarchive: (budget: BudgetDto) => void;
  summary: BudgetSummaryDto | null;
  transactions: TransactionDto[];
}) {
  const [isAddingPeriod, setIsAddingPeriod] = useState(false);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [showPerformance, setShowPerformance] = useState(false);
  /** Groups category plans into the user-facing period records, newest first. */
  const periods = useMemo(
    () =>
      Object.entries(
        allocations.reduce<Record<string, BudgetAllocationDto[]>>((groups, allocation) => {
          const key = `${allocation.periodStartsOn}|${allocation.periodEndsOn}`;
          (groups[key] ??= []).push(allocation);
          return groups;
        }, {}),
      )
        .map(([key, periodAllocations]) => ({
          key,
          startsOn: periodAllocations[0].periodStartsOn,
          endsOn: periodAllocations[0].periodEndsOn,
          count: periodAllocations.length,
        }))
        .sort((left, right) => right.endsOn.localeCompare(left.endsOn)),
    [allocations],
  );
  const editable = !budget.isArchived;
  return (
    <section className="screen-stack budget-detail-screen" aria-labelledby="budget-detail-heading">
      <div className="screen-heading">
        <button
          aria-label="Back to budgets"
          className="icon-button secondary-button"
          onClick={onBack}
          type="button"
        >
          ←
        </button>
        {editable && (
          <button
            aria-label="Edit budget"
            className="icon-button secondary-button"
            disabled={disabled}
            onClick={() => setIsEditingBudget(true)}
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
            <h2 id="budget-detail-heading">{budget.name}</h2>
          </div>
          <p className="budget-card-meta">
            {budget.currency}
            {budget.isArchived ? " · archived" : " · active"}
          </p>
        </div>
        {budget.isArchived && (
          <p>
            This archived budget is read-only. Its periods and transactions remain available for
            reference.
          </p>
        )}
        <hr className="account-section-divider" />
        <div className="account-transactions-heading">
          <h3>Budget periods</h3>
          <p>Current and historical periods, with the newest first.</p>
        </div>
        {editable && (
          <button
            aria-label="Add budget period"
            className="icon-button"
            disabled={disabled}
            onClick={() => setIsAddingPeriod(true)}
            title="Add budget period"
            type="button"
          >
            +
          </button>
        )}
        {periods.length === 0 ? (
          <p>No budget periods yet. Add one to start planning.</p>
        ) : (
          <ul className="budget-list">
            {periods.map((period) => (
              <li key={period.key}>
                <button
                  className="budget-card"
                  onClick={() => onOpenPeriod(period.startsOn, period.endsOn)}
                  type="button"
                >
                  <span className="budget-card-copy">
                    <span className="budget-card-name">
                      {period.startsOn} to {period.endsOn}
                    </span>
                    <span className="budget-card-meta">
                      {period.count} planned categor{period.count === 1 ? "y" : "ies"}
                    </span>
                  </span>
                  <span aria-hidden="true" className="budget-card-arrow">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <hr className="account-section-divider" />
        <div className="account-transactions-heading">
          <h3>Current transactions</h3>
          <p>Recent transactions associated with this budget.</p>
        </div>
        {transactions.length === 0 ? (
          <p>No transactions have been recorded for this budget.</p>
        ) : (
          <ul className="record-list account-transaction-list">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <span>
                  {transaction.occurredOn} · {transaction.amount.formattedAmount} ·{" "}
                  {transaction.entryType}
                  {transaction.payee ? ` · ${transaction.payee}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="record-actions">
          <button
            className="secondary-button"
            onClick={() => setShowPerformance(true)}
            type="button"
          >
            Budget performance
          </button>
        </div>
        {editable && (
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
        {budget.isArchived && (
          <div className="budget-detail-actions">
            <button
              className="secondary-button"
              disabled={disabled}
              onClick={() => onUnarchive(budget)}
              type="button"
            >
              Unarchive budget
            </button>
          </div>
        )}
      </section>
      {isAddingPeriod && (
        <Modal title="Add budget period" onClose={() => setIsAddingPeriod(false)}>
          <PeriodPlanForm
            budget={budget}
            categories={categories}
            disabled={disabled}
            onSubmit={(event) => {
              onSubmitAllocation(event);
              setIsAddingPeriod(false);
            }}
          />
        </Modal>
      )}
      {isEditingBudget && (
        <Modal title="Edit budget" onClose={() => setIsEditingBudget(false)}>
          <form
            className="compact-form"
            onSubmit={(event) => {
              event.preventDefault();
              void onEdit({
                id: budget.id,
                name: String(new FormData(event.currentTarget).get("budgetName")),
              }).then(() => setIsEditingBudget(false));
            }}
          >
            <label htmlFor="edit-budget-name">Name</label>
            <input
              defaultValue={budget.name}
              id="edit-budget-name"
              maxLength={100}
              name="budgetName"
              required
            />
            <button disabled={disabled}>Save budget</button>
          </form>
        </Modal>
      )}
      {showPerformance && (
        <Modal title="Budget performance" onClose={() => setShowPerformance(false)}>
          <BudgetPeriodSummary budgets={[budget]} onSubmit={onSubmitSummary} summary={summary} />
        </Modal>
      )}
    </section>
  );
}

/** Starts a period by saving its first category plan; periods are derived from their plans. */
function PeriodPlanForm({
  budget,
  categories,
  disabled,
  onSubmit,
}: {
  budget: BudgetDto;
  categories: CategoryDto[];
  disabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="compact-form" onSubmit={onSubmit}>
      <input name="allocationBudgetId" type="hidden" value={budget.id} />
      <label htmlFor="allocation-category">Category</label>
      <select id="allocation-category" name="allocationCategoryId" required>
        <option value="">Choose a category</option>
        {categories
          .filter((category) => !category.isArchived)
          .map((category) => (
            <option key={category.id} value={category.id}>
              {category.name} ({category.categoryKind})
            </option>
          ))}
      </select>
      <label htmlFor="allocation-period-start">Period starts</label>
      <input id="allocation-period-start" name="allocationPeriodStartsOn" required type="date" />
      <label htmlFor="allocation-period-end">Period ends</label>
      <input id="allocation-period-end" name="allocationPeriodEndsOn" required type="date" />
      <label htmlFor="allocation-planned">Planned amount</label>
      <input
        id="allocation-planned"
        inputMode="decimal"
        name="allocationPlannedAmount"
        pattern="-?[0-9]+(\\.[0-9]{1,2})?"
        required
      />
      <label htmlFor="allocation-notes">Notes (optional)</label>
      <input id="allocation-notes" maxLength={500} name="allocationNotes" />
      <button disabled={disabled}>Save period</button>
    </form>
  );
}
