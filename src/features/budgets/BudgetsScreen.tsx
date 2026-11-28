import type { FormEvent } from "react";
import type {
  BudgetAllocationDto,
  BudgetDto,
  BudgetSummaryDto,
  CategoryDto,
} from "../../api/contracts";
import { AllocationManager } from "./AllocationManager";
import { BudgetForm } from "./BudgetForm";
import { BudgetList } from "./BudgetList";
import { BudgetPeriodSummary } from "./BudgetPeriodSummary";

/** Brings budget setup, period planning, and period results into one focused screen. */
export function BudgetsScreen({
  allocations,
  budgets,
  categories,
  disabled,
  onArchive,
  onEdit,
  onRemoveAllocation,
  onSubmitAllocation,
  onSubmitBudget,
  onSubmitSummary,
  summary,
}: {
  allocations: BudgetAllocationDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onArchive: (budget: BudgetDto) => void;
  onEdit: (budget: BudgetDto) => void;
  onRemoveAllocation: (allocation: BudgetAllocationDto) => void;
  onSubmitAllocation: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitBudget: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSummary: (event: FormEvent<HTMLFormElement>) => void;
  summary: BudgetSummaryDto | null;
}) {
  return (
    <section aria-labelledby="budgets-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Planning</p>
          <h2 id="budgets-heading">Budgets</h2>
          <p>Set category plans and review protected period results.</p>
        </div>
      </div>
      <div className="screen-grid">
        <BudgetForm disabled={disabled} onSubmit={onSubmitBudget} />
        <section className="content-card" aria-labelledby="budget-list-heading">
          <h3 id="budget-list-heading">Your budgets</h3>
          <BudgetList budgets={budgets} disabled={disabled} onArchive={onArchive} onEdit={onEdit} />
        </section>
      </div>
      <div className="screen-grid">
        <AllocationManager
          allocations={allocations}
          budgets={budgets}
          categories={categories}
          disabled={disabled}
          onRemove={onRemoveAllocation}
          onSubmit={onSubmitAllocation}
        />
        <BudgetPeriodSummary budgets={budgets} onSubmit={onSubmitSummary} summary={summary} />
      </div>
    </section>
  );
}
