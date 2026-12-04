import type { FormEvent } from "react";
import type { BudgetAllocationDto, BudgetDto, CategoryDto } from "../../api/contracts";

/** Maintains the selected-period category planning records. */
export function AllocationManager({
  allocations,
  budgets,
  categories,
  disabled,
  onRemove,
  onSubmit,
}: {
  allocations: BudgetAllocationDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onRemove: (allocation: BudgetAllocationDto) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="content-card" aria-labelledby="allocation-heading">
      <h3 id="allocation-heading">Plan a budget period</h3>
      <form className="compact-form" onSubmit={onSubmit}>
        <label htmlFor="allocation-budget">Budget</label>
        <select id="allocation-budget" name="allocationBudgetId" required>
          <option value="">Choose a budget</option>
          {budgets
            .filter((budget) => !budget.isArchived)
            .map((budget) => (
              <option key={budget.id} value={budget.id}>
                {budget.name} ({budget.currency})
              </option>
            ))}
        </select>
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
          pattern="-?[0-9]+(\.[0-9]{1,2})?"
          required
        />
        <label htmlFor="allocation-notes">Notes (optional)</label>
        <input id="allocation-notes" maxLength={500} name="allocationNotes" />
        <button disabled={disabled}>Save plan</button>
      </form>
      <h4>Saved plans</h4>
      {allocations.length === 0 ? (
        <p>No period plans yet.</p>
      ) : (
        <ul className="record-list">
          {allocations.map((allocation) => {
            const budget = budgets.find((candidate) => candidate.id === allocation.budgetId);
            const category = categories.find((candidate) => candidate.id === allocation.categoryId);
            return (
              <li key={allocation.id}>
                <span>
                  {budget?.name ?? "Unknown budget"} · {category?.name ?? "Unknown category"} ·{" "}
                  {allocation.periodStartsOn} to {allocation.periodEndsOn} ·{" "}
                  {allocation.planned.formattedAmount}
                  {allocation.notes ? ` · ${allocation.notes}` : ""}
                </span>
                <button
                  className="danger-button"
                  disabled={disabled}
                  onClick={() => onRemove(allocation)}
                  type="button"
                >
                  Remove plan
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
