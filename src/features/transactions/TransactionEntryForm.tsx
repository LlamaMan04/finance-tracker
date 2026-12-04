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

/** Formats the local current day for a native date input without a UTC date shift. */
function getTodayDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

/** Captures immutable income or expense entry input and delegates validation to Rust. */
export function TransactionEntryForm({
  accounts,
  budgets,
  categories,
  disabled,
  fixedAccountId,
  onSubmit,
}: {
  accounts: AccountDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  disabled: boolean;
  /** Supplies the active account when the form is opened from account detail. */
  fixedAccountId?: string;
  onSubmit: (input: Record<string, string | TransactionAllocationInput[]>) => Promise<void>;
}) {
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [isSplit, setIsSplit] = useState(false);
  const [allocationRows, setAllocationRows] = useState<AllocationRow[]>([]);
  const [showPayee, setShowPayee] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const eligibleCategories = categories.filter(
    (category) => !category.isArchived && category.categoryKind === kind,
  );

  /** Adds one temporary split without performing financial calculations in React. */
  function addSplit() {
    setAllocationRows((rows) => [...rows, { id: crypto.randomUUID(), categoryId: "", amount: "" }]);
  }
  /** Applies the domain sign convention after the user enters an unsigned amount. */
  function signedAmount(amount: string) {
    const unsignedAmount = amount.replace(/^-/, "");
    return kind === "expense" ? `-${unsignedAmount}` : unsignedAmount;
  }
  /** Submits form fields with exact amount strings and clear temporary split state after success. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    /** Derives currency from the selected account so transactions cannot disagree with it. */
    const accountId = fixedAccountId ?? String(values.get("transactionAccountId") ?? "");
    const account = accounts.find((candidate) => candidate.id === accountId);
    void onSubmit({
      accountId,
      budgetId: String(values.get("transactionBudgetId") ?? ""),
      categoryId: String(values.get("transactionCategoryId") ?? ""),
      entryType: kind,
      amount: signedAmount(String(values.get("transactionAmount") ?? "")),
      currency: account?.currency ?? "",
      occurredOn: String(values.get("transactionOccurredOn") ?? ""),
      payee: String(values.get("transactionPayee") ?? ""),
      description: String(values.get("transactionDescription") ?? ""),
      notes: String(values.get("transactionNotes") ?? ""),
      allocations: isSplit
        ? allocationRows.map(({ categoryId, amount }) => ({
            categoryId,
            amount: signedAmount(amount),
          }))
        : [],
    })
      .then(() => {
        form.reset();
        setKind("expense");
        setIsSplit(false);
        setAllocationRows([]);
        setShowPayee(false);
        setShowDescription(false);
        setShowNotes(false);
      })
      .catch(() => undefined);
  }

  return (
    <section className="content-card" aria-labelledby="entry-heading">
      <h3 id="entry-heading">Add income or expense</h3>
      <p>The transaction type determines whether the amount is added or subtracted.</p>
      <form className="compact-form" onSubmit={submit}>
        {!fixedAccountId && (
          <>
            <label htmlFor="transaction-account">Account</label>
            <select id="transaction-account" name="transactionAccountId" required>
              <option value="">Choose an account</option>
              {activeAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.currency})
                </option>
              ))}
            </select>
          </>
        )}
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
        <label htmlFor="transaction-amount">Amount</label>
        <input
          id="transaction-amount"
          inputMode="decimal"
          name="transactionAmount"
          pattern="[0-9]+(\.[0-9]{1,2})?"
          required
        />
        <label htmlFor="transaction-occurred-on">Date</label>
        <input
          defaultValue={getTodayDate()}
          id="transaction-occurred-on"
          name="transactionOccurredOn"
          required
          type="date"
        />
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
              Split amounts must total the transaction amount.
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
                          ? { ...candidate, amount: event.currentTarget.value }
                          : candidate,
                      ),
                    )
                  }
                  required
                  value={row.amount}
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
        {!showPayee && (
          <button className="form-link" onClick={() => setShowPayee(true)} type="button">
            + Payee
          </button>
        )}
        {showPayee && (
          <>
            <label htmlFor="transaction-payee">Payee</label>
            <input id="transaction-payee" maxLength={200} name="transactionPayee" />
          </>
        )}
        {!showDescription && (
          <button className="form-link" onClick={() => setShowDescription(true)} type="button">
            + Description
          </button>
        )}
        {showDescription && (
          <>
            <label htmlFor="transaction-description">Description</label>
            <input id="transaction-description" maxLength={500} name="transactionDescription" />
          </>
        )}
        {!showNotes && (
          <button className="form-link" onClick={() => setShowNotes(true)} type="button">
            + Notes
          </button>
        )}
        {showNotes && (
          <>
            <label htmlFor="transaction-notes">Notes</label>
            <textarea id="transaction-notes" maxLength={4000} name="transactionNotes" />
          </>
        )}
        <button disabled={disabled}>Record transaction</button>
      </form>
    </section>
  );
}
