import { useState, type FormEvent } from "react";
import type {
  AccountDto,
  BudgetDto,
  CategoryDto,
  TransactionAllocationInput,
} from "../../api/contracts";

/** Holds an unsubmitted category split that is never persisted by the UI. */
interface AllocationRow extends TransactionAllocationInput {
  id: string;
}

/** Captures immutable income or expense entry input and delegates validation to Rust. */
export function TransactionEntryForm({
  accounts,
  budgets,
  categories,
  disabled,
  initialAccountId,
  onSubmit,
}: {
  accounts: AccountDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  initialAccountId?: string;
  onSubmit: (input: Record<string, string | TransactionAllocationInput[]>) => Promise<void>;
}) {
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [isSplit, setIsSplit] = useState(false);
  const [allocationRows, setAllocationRows] = useState<AllocationRow[]>([]);
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const eligibleCategories = categories.filter(
    (category) => !category.isArchived && category.categoryKind === kind,
  );

  /** Adds one temporary split without performing financial calculations in React. */
  function addSplit() {
    setAllocationRows((rows) => [
      ...rows,
      { id: crypto.randomUUID(), categoryId: "", minorUnits: "" },
    ]);
  }
  /** Submits form fields with exact amount strings and clear temporary split state after success. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void onSubmit({
      accountId: String(values.get("transactionAccountId") ?? ""),
      budgetId: String(values.get("transactionBudgetId") ?? ""),
      categoryId: String(values.get("transactionCategoryId") ?? ""),
      entryType: kind,
      amount: String(values.get("transactionAmount") ?? ""),
      currency: String(values.get("transactionCurrency") ?? ""),
      occurredOn: String(values.get("transactionOccurredOn") ?? ""),
      payee: String(values.get("transactionPayee") ?? ""),
      description: String(values.get("transactionDescription") ?? ""),
      notes: String(values.get("transactionNotes") ?? ""),
      allocations: isSplit
        ? allocationRows.map(({ categoryId, minorUnits }) => ({ categoryId, minorUnits }))
        : [],
    })
      .then(() => {
        form.reset();
        setKind("expense");
        setIsSplit(false);
        setAllocationRows([]);
      })
      .catch(() => undefined);
  }

  return (
    <section className="content-card" aria-labelledby="entry-heading">
      <h3 id="entry-heading">Add income or expense</h3>
      <p>Use positive amounts for income and negative amounts for expenses.</p>
      <form className="compact-form" onSubmit={submit}>
        <label htmlFor="transaction-account">Account</label>
        <select
          defaultValue={initialAccountId ?? ""}
          id="transaction-account"
          name="transactionAccountId"
          required
        >
          <option value="">Choose an account</option>
          {activeAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.currency})
            </option>
          ))}
        </select>
        <label htmlFor="transaction-kind">Type</label>
        <select
          id="transaction-kind"
          onChange={(event) => {
            setKind(event.currentTarget.value as "income" | "expense");
            setAllocationRows((rows) => rows.map((row) => ({ ...row, categoryId: "" })));
          }}
          value={kind}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <label className="checkbox-label">
          <input
            checked={isSplit}
            onChange={(event) => {
              setIsSplit(event.currentTarget.checked);
              if (event.currentTarget.checked && allocationRows.length === 0) addSplit();
            }}
            type="checkbox"
          />
          Split across categories
        </label>
        {!isSplit && (
          <>
            <label htmlFor="transaction-category">Category (optional)</label>
            <select id="transaction-category" name="transactionCategoryId">
              <option value="">No category</option>
              {eligibleCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </>
        )}
        {isSplit && (
          <fieldset>
            <legend>Category splits</legend>
            <p>
              Each regular money amount must use the transaction sign and total the transaction
              amount.
            </p>
            {allocationRows.map((row, index) => (
              <div className="split-row" key={row.id}>
                <label htmlFor={`split-category-${row.id}`}>Split {index + 1} category</label>
                <select
                  id={`split-category-${row.id}`}
                  onChange={(event) =>
                    setAllocationRows((rows) =>
                      rows.map((candidate) =>
                        candidate.id === row.id
                          ? { ...candidate, categoryId: event.currentTarget.value }
                          : candidate,
                      ),
                    )
                  }
                  required
                  value={row.categoryId}
                >
                  <option value="">Choose a category</option>
                  {eligibleCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <label htmlFor={`split-amount-${row.id}`}>Split {index + 1} amount</label>
                <input
                  id={`split-amount-${row.id}`}
                  inputMode="decimal"
                  onChange={(event) =>
                    setAllocationRows((rows) =>
                      rows.map((candidate) =>
                        candidate.id === row.id
                          ? { ...candidate, minorUnits: event.currentTarget.value }
                          : candidate,
                      ),
                    )
                  }
                  required
                  value={row.minorUnits}
                />
                <button
                  className="secondary-button"
                  disabled={disabled}
                  onClick={() =>
                    setAllocationRows((rows) => rows.filter((candidate) => candidate.id !== row.id))
                  }
                  type="button"
                >
                  Remove split
                </button>
              </div>
            ))}
            <button
              className="secondary-button"
              disabled={disabled}
              onClick={addSplit}
              type="button"
            >
              Add category split
            </button>
          </fieldset>
        )}
        <label htmlFor="transaction-budget">Budget (optional)</label>
        <select id="transaction-budget" name="transactionBudgetId">
          <option value="">No budget</option>
          {budgets
            .filter((budget) => !budget.isArchived)
            .map((budget) => (
              <option key={budget.id} value={budget.id}>
                {budget.name} ({budget.currency})
              </option>
            ))}
        </select>
        <label htmlFor="transaction-amount">Amount</label>
        <input
          id="transaction-amount"
          inputMode="decimal"
          name="transactionAmount"
          pattern="-?[0-9]+(\.[0-9]{1,2})?"
          required
        />
        <label htmlFor="transaction-currency">Currency</label>
        <input
          defaultValue="USD"
          id="transaction-currency"
          maxLength={3}
          name="transactionCurrency"
          required
        />
        <label htmlFor="transaction-occurred-on">Date</label>
        <input id="transaction-occurred-on" name="transactionOccurredOn" required type="date" />
        <label htmlFor="transaction-payee">Payee (optional)</label>
        <input id="transaction-payee" maxLength={200} name="transactionPayee" />
        <label htmlFor="transaction-description">Description (optional)</label>
        <input id="transaction-description" maxLength={500} name="transactionDescription" />
        <label htmlFor="transaction-notes">Notes (optional)</label>
        <textarea id="transaction-notes" maxLength={4000} name="transactionNotes" />
        <button disabled={disabled}>Record transaction</button>
      </form>
    </section>
  );
}
