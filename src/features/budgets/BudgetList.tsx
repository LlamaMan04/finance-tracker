import type { BudgetDto } from "../../api/contracts";

/** Renders budgets with controls that preserve historical data through archival. */
export function BudgetList({
  budgets,
  disabled,
  onArchive,
  onEdit,
}: {
  budgets: BudgetDto[];
  disabled: boolean;
  onArchive: (budget: BudgetDto) => void;
  onEdit: (budget: BudgetDto) => void;
}) {
  if (budgets.length === 0) return <p>No budgets yet.</p>;
  return (
    <ul className="record-list">
      {budgets.map((budget) => (
        <li key={budget.id}>
          <span>
            {budget.name} · {budget.currency}
            {budget.isArchived ? " · archived" : ""}
          </span>
          {!budget.isArchived && (
            <span className="record-actions">
              <button
                className="secondary-button"
                disabled={disabled}
                onClick={() => onEdit(budget)}
                type="button"
              >
                Edit
              </button>
              <button
                className="danger-button"
                disabled={disabled}
                onClick={() => onArchive(budget)}
                type="button"
              >
                Archive
              </button>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
