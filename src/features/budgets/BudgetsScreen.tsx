import { useState, type FormEvent } from "react";
import type {
  AccountDto,
  BudgetAllocationDto,
  BudgetDto,
  BudgetSummaryDto,
  BudgetUpdateInput,
  CategoryDto,
  TransactionAllocationInput,
  TransactionEditInput,
  TransactionDto,
} from "../../api/contracts";
import { Modal } from "../../components/Modal";
import { BudgetDetail } from "./BudgetDetail";
import { BudgetForm } from "./BudgetForm";
import { BudgetList } from "./BudgetList";
import { BudgetPeriodScreen } from "./BudgetPeriodScreen";

/** Routes among active/archived budget lists, a budget's details, and a selected period. */
export function BudgetsScreen(props: {
  accounts: AccountDto[];
  allocations: BudgetAllocationDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onAddTransaction: (input: Record<string, string | TransactionAllocationInput[]>) => Promise<void>;
  onAdjustTransaction: (input: TransactionEditInput) => Promise<void>;
  onArchive: (budget: BudgetDto) => void;
  onBack: () => void;
  onEdit: (input: BudgetUpdateInput) => Promise<void>;
  onEditPeriod: (
    allocations: BudgetAllocationDto[],
    startsOn: string,
    endsOn: string,
  ) => Promise<void>;
  onNextTransactionPage: () => void;
  onPreviousTransactionPage: () => void;
  onRemoveAllocation: (allocation: BudgetAllocationDto) => void;
  onReverseTransaction: (transaction: TransactionDto) => void;
  onSelectBudget: (budgetId: string) => void;
  onSelectPeriod: (startsOn: string, endsOn: string) => void;
  onSubmitAllocation: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitBudget: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSummary: (event: FormEvent<HTMLFormElement>) => void;
  onUnarchive: (budget: BudgetDto) => void;
  selectedBudgetId: string | null;
  summary: BudgetSummaryDto | null;
  transactionPage: number;
  transactionTotalCount: number;
  transactions: TransactionDto[];
}) {
  const [isCreatingBudget, setIsCreatingBudget] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<{ startsOn: string; endsOn: string } | null>(
    null,
  );
  const selectedBudget =
    props.budgets.find((budget) => budget.id === props.selectedBudgetId) ?? null;
  if (selectedBudget && selectedPeriod)
    return (
      <BudgetPeriodScreen
        accounts={props.accounts}
        allocations={props.allocations.filter(
          (allocation) =>
            allocation.budgetId === selectedBudget.id &&
            allocation.periodStartsOn === selectedPeriod.startsOn &&
            allocation.periodEndsOn === selectedPeriod.endsOn,
        )}
        budget={selectedBudget}
        categories={props.categories}
        disabled={props.disabled}
        onAddTransaction={props.onAddTransaction}
        onAdjustTransaction={props.onAdjustTransaction}
        onBack={() => {
          setSelectedPeriod(null);
          props.onSelectBudget(selectedBudget.id);
        }}
        onEditPeriod={(startsOn, endsOn) =>
          props.onEditPeriod(
            props.allocations.filter(
              (allocation) =>
                allocation.budgetId === selectedBudget.id &&
                allocation.periodStartsOn === selectedPeriod.startsOn &&
                allocation.periodEndsOn === selectedPeriod.endsOn,
            ),
            startsOn,
            endsOn,
          )
        }
        onNextPage={props.onNextTransactionPage}
        onPreviousPage={props.onPreviousTransactionPage}
        onRemoveAllocation={props.onRemoveAllocation}
        onReverseTransaction={props.onReverseTransaction}
        page={props.transactionPage}
        periodEndsOn={selectedPeriod.endsOn}
        periodStartsOn={selectedPeriod.startsOn}
        totalCount={props.transactionTotalCount}
        transactions={props.transactions}
      />
    );
  if (selectedBudget)
    return (
      <BudgetDetail
        allocations={props.allocations.filter(
          (allocation) => allocation.budgetId === selectedBudget.id,
        )}
        budget={selectedBudget}
        categories={props.categories}
        disabled={props.disabled}
        onArchive={props.onArchive}
        onBack={props.onBack}
        onEdit={props.onEdit}
        onOpenPeriod={(startsOn, endsOn) => {
          setSelectedPeriod({ startsOn, endsOn });
          props.onSelectPeriod(startsOn, endsOn);
        }}
        onSubmitAllocation={props.onSubmitAllocation}
        onSubmitSummary={props.onSubmitSummary}
        onUnarchive={props.onUnarchive}
        summary={props.summary?.budgetId === selectedBudget.id ? props.summary : null}
        transactions={props.transactions}
      />
    );
  const activeBudgets = props.budgets.filter((budget) => !budget.isArchived);
  const archivedBudgets = props.budgets.filter((budget) => budget.isArchived);
  return (
    <section aria-labelledby="budgets-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Planning</p>
          <h2 id="budgets-heading">Budgets</h2>
          <p>Select a budget to plan periods, review performance, and inspect transactions.</p>
        </div>
        <button
          aria-label="Add budget"
          className="icon-button"
          disabled={props.disabled}
          onClick={() => setIsCreatingBudget(true)}
          title="Add budget"
          type="button"
        >
          +
        </button>
      </div>
      <section aria-labelledby="budget-list-heading" className="content-card">
        <h3 id="budget-list-heading">Active budgets</h3>
        <BudgetList budgets={activeBudgets} onSelect={props.onSelectBudget} />
      </section>
      <section aria-labelledby="archived-budget-list-heading" className="content-card">
        <h3 id="archived-budget-list-heading">Archived budgets</h3>
        <p>Archived budgets are view-only until restored.</p>
        <BudgetList budgets={archivedBudgets} onSelect={props.onSelectBudget} />
      </section>
      {isCreatingBudget && (
        <Modal title="Add budget" onClose={() => setIsCreatingBudget(false)}>
          <BudgetForm
            disabled={props.disabled}
            onSubmit={(event) => {
              props.onSubmitBudget(event);
              setIsCreatingBudget(false);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
