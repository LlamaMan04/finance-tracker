import type { FormEvent } from "react";

/** Captures a new budget's display name and currency inside a focused modal. */
export function BudgetForm({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="compact-form" onSubmit={onSubmit}>
      <label htmlFor="budget-name">Name</label>
      <input id="budget-name" maxLength={100} name="budgetName" required />
      <label htmlFor="budget-currency">Currency</label>
      <input defaultValue="USD" id="budget-currency" maxLength={3} name="budgetCurrency" required />
      <button disabled={disabled}>Create budget</button>
    </form>
  );
}
