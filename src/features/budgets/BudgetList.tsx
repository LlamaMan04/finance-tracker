import type { BudgetDto } from "../../api/contracts";

/** Renders the list-first Budgets landing screen. */
export function BudgetList({
  budgets,
  onSelect,
}: {
  budgets: BudgetDto[];
  onSelect: (budgetId: string) => void;
}) {
  if (budgets.length === 0) return <p>No budgets yet. Add one to start planning.</p>;
  return (
    <ul className="budget-list">
      {budgets.map((budget) => (
        <li key={budget.id}>
          <button className="budget-card" onClick={() => onSelect(budget.id)} type="button">
            <span className="budget-card-copy">
              <span className="budget-card-name">{budget.name}</span>
              <span className="budget-card-meta">
                {budget.currency}
                {budget.isArchived ? " · archived" : " · active"}
              </span>
            </span>
            <span aria-hidden="true" className="budget-card-arrow">
              ›
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
