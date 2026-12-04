import type { FormEvent } from "react";
import type { BudgetDto, BudgetSummaryDto } from "../../api/contracts";

/** Displays Rust-authoritative selected-period budget results and no frontend arithmetic. */
export function BudgetPeriodSummary({
  budgets,
  onSubmit,
  summary,
}: {
  budgets: BudgetDto[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  summary: BudgetSummaryDto | null;
}) {
  return (
    <section className="content-card" aria-labelledby="period-summary-heading">
      <h3 id="period-summary-heading">Budget period results</h3>
      <form className="compact-form" onSubmit={onSubmit}>
        <label htmlFor="summary-budget">Budget</label>
        <select id="summary-budget" name="summaryBudgetId" required>
          <option value="">Choose a budget</option>
          {budgets.map((budget) => (
            <option key={budget.id} value={budget.id}>
              {budget.name} ({budget.currency})
            </option>
          ))}
        </select>
        <label htmlFor="summary-period-start">Period starts</label>
        <input id="summary-period-start" name="summaryPeriodStartsOn" required type="date" />
        <label htmlFor="summary-period-end">Period ends</label>
        <input id="summary-period-end" name="summaryPeriodEndsOn" required type="date" />
        <button>View results</button>
      </form>
      {summary !== null && (
        <div aria-live="polite" className="budget-summary">
          <p>
            {summary.periodStartsOn} to {summary.periodEndsOn} · planned{" "}
            {summary.planned.formattedAmount} · actual {summary.actual.formattedAmount} · remaining{" "}
            {summary.remaining.formattedAmount}.
          </p>
          {summary.categories.length === 0 ? (
            <p>No planned or categorized activity matches this exact period.</p>
          ) : (
            <ul className="record-list">
              {summary.categories.map((category) => (
                <li key={category.categoryId}>
                  <span>
                    {category.categoryName} · {category.categoryKind}
                  </span>
                  <span>
                    Planned {category.planned.formattedAmount} · Actual{" "}
                    {category.actual.formattedAmount} · Remaining{" "}
                    {category.remaining.formattedAmount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
