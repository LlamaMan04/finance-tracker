import { useState, type FormEvent, type ReactNode } from "react";
import type {
  AccountBalanceDto,
  AccountDto,
  AccountUpdateInput,
  CategoryDto,
  TransactionAdjustmentInput,
  TransactionDto,
} from "../../api/contracts";
import {
  balanceTone,
  formatAccountType,
  formatMinorAmount,
  formatMinorCurrency,
  moneyAmountToMinorUnits,
} from "./formatMoney";

/** Renders one selected account with its server-filtered transaction page. */
export function AccountDetail({
  account,
  balance,
  categories,
  disabled,
  onAddTransaction,
  onAdjustTransaction,
  onBack,
  onEditAccount,
  onNextPage,
  onPreviousPage,
  onReverse,
  page,
  totalCount,
  transactions,
}: {
  account: AccountDto | null;
  balance: AccountBalanceDto | null;
  categories: CategoryDto[];
  disabled: boolean;
  onAddTransaction: () => void;
  onAdjustTransaction: (input: TransactionAdjustmentInput) => Promise<void>;
  onBack: () => void;
  onEditAccount: (input: AccountUpdateInput) => Promise<void>;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onReverse: (transaction: TransactionDto) => void;
  page: number;
  totalCount: number;
  transactions: TransactionDto[];
}) {
  /** Holds only the transaction whose immutable correction form is open. */
  const [transactionToAdjust, setTransactionToAdjust] = useState<TransactionDto | null>(null);
  /** Controls the account-detail edit modal without persisting form state. */
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  if (!account)
    return (
      <section className="content-card account-detail-empty">
        <h3>Account details</h3>
        <p>Select an account to view its current total and transactions.</p>
      </section>
    );
  /** Keeps the Rust-authored balance exact while applying display-only currency formatting. */
  const balanceMinorUnits = balance?.balanceMinorUnits ?? "0";
  /** Matches the types accepted by the immutable adjustment command. */
  const canAdjust = (transaction: TransactionDto) =>
    transaction.entryType === "income" || transaction.entryType === "expense";
  return (
    <section
      className="screen-stack account-detail-screen"
      aria-labelledby="account-detail-heading"
    >
      <div className="screen-heading">
        <button
          aria-label="Back to accounts"
          className="icon-button secondary-button"
          onClick={onBack}
          title="Back to accounts"
          type="button"
        >
          ←
        </button>
        {!account.isArchived && (
          <button
            aria-label="Edit account"
            className="icon-button secondary-button"
            disabled={disabled}
            onClick={() => setIsEditingAccount(true)}
            title="Edit account"
            type="button"
          >
            ✎
          </button>
        )}
      </div>
      <section className="content-card account-detail" aria-labelledby="account-detail-heading">
        <div className="account-detail-heading">
          <div>
            <p className="eyebrow">Selected account</p>
            <h3 id="account-detail-heading">{account.name}</h3>
            <p>
              {formatAccountType(account.accountType)} · {account.currency}
              {account.isArchived ? " · archived" : ""}
            </p>
          </div>
          <div className="account-total">
            <strong className={`money-${balanceTone(balanceMinorUnits)}`}>
              {formatMinorCurrency(balanceMinorUnits, account.currency)}
            </strong>
          </div>
        </div>
        {account.accountType === "credit_card" && (
          <p className="account-detail-note">
            This signed ledger balance uses the app’s account convention: a negative value
            represents an amount owed.
          </p>
        )}
        <hr className="account-section-divider" />
        <div className="account-transactions-heading">
          <h4>Transactions</h4>
          {!account.isArchived && (
            <button
              aria-label="Add transaction"
              className="icon-button"
              disabled={disabled}
              onClick={onAddTransaction}
              title="Add transaction"
              type="button"
            >
              +
            </button>
          )}
        </div>
        {transactions.length === 0 ? (
          <p>No transactions have been recorded for this account.</p>
        ) : (
          <ul className="record-list account-transaction-list">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <div>
                  <strong>
                    {formatMinorCurrency(transaction.minorUnits, transaction.currency)}
                  </strong>
                  <span>
                    {transaction.occurredOn} · {transaction.entryType}
                    {transaction.payee ? ` · ${transaction.payee}` : ""}
                    {transaction.description ? ` · ${transaction.description}` : ""}
                    {transaction.allocations.length > 0
                      ? ` · ${transaction.allocations.length} split categories`
                      : ""}
                  </span>
                </div>
                <div className="transaction-card-action">
                  {canAdjust(transaction) && (
                    <button
                      aria-label="Edit transaction"
                      className="icon-button secondary-button"
                      disabled={disabled}
                      onClick={() => setTransactionToAdjust(transaction)}
                      title="Edit transaction"
                      type="button"
                    >
                      ✎
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="record-actions">
          <button
            className="secondary-button"
            disabled={disabled || page === 0}
            onClick={onPreviousPage}
            type="button"
          >
            Previous page
          </button>
          <button
            className="secondary-button"
            disabled={disabled || (page + 1) * 20 >= totalCount}
            onClick={onNextPage}
            type="button"
          >
            Next page
          </button>
        </div>
      </section>
      {isEditingAccount && (
        <Modal title="Edit account" onClose={() => setIsEditingAccount(false)}>
          <AccountEditForm
            account={account}
            disabled={disabled}
            onCancel={() => setIsEditingAccount(false)}
            onSubmit={async (input) => {
              await onEditAccount(input);
              setIsEditingAccount(false);
            }}
          />
        </Modal>
      )}
      {transactionToAdjust && (
        <Modal title="Edit transaction" onClose={() => setTransactionToAdjust(null)}>
          <TransactionAdjustmentForm
            categories={categories}
            disabled={disabled}
            onCancel={() => setTransactionToAdjust(null)}
            onReverse={() => onReverse(transactionToAdjust)}
            onSubmit={async (input) => {
              await onAdjustTransaction(input);
              setTransactionToAdjust(null);
            }}
            transaction={transactionToAdjust}
          />
        </Modal>
      )}
    </section>
  );
}

/** Renders an accessible application modal without relying on a browser prompt. */
function Modal({
  children,
  onClose,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-modal="true"
        aria-labelledby="account-modal-heading"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <h3 id="account-modal-heading">{title}</h3>
          <button
            aria-label={`Close ${title}`}
            className="secondary-button"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

/** Edits mutable account display fields while preserving its original opening balance and currency. */
function AccountEditForm({
  account,
  disabled,
  onCancel,
  onSubmit,
}: {
  account: AccountDto;
  disabled: boolean;
  onCancel: () => void;
  onSubmit: (input: AccountUpdateInput) => Promise<void>;
}) {
  /** Converts the modal's values into the narrow account-update command contract. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void onSubmit({
      id: account.id,
      name: String(values.get("accountName") ?? ""),
      accountType: String(values.get("accountType") ?? "") as AccountDto["accountType"],
    }).catch(() => undefined);
  }
  return (
    <form className="compact-form" onSubmit={submit}>
      <label htmlFor="edit-account-name">Name</label>
      <input
        defaultValue={account.name}
        id="edit-account-name"
        maxLength={100}
        name="accountName"
        required
      />
      <label htmlFor="edit-account-type">Type</label>
      <select defaultValue={account.accountType} id="edit-account-type" name="accountType">
        <option value="cash">Cash</option>
        <option value="checking">Checking</option>
        <option value="savings">Savings</option>
        <option value="credit_card">Credit card</option>
        <option value="other">Other</option>
      </select>
      <p>Opening balance and currency cannot be changed after account creation.</p>
      <div className="record-actions">
        <button disabled={disabled}>Save account</button>
        <button className="secondary-button" disabled={disabled} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Collects replacement values that Rust converts into an immutable correction entry. */
function TransactionAdjustmentForm({
  categories,
  disabled,
  onCancel,
  onReverse,
  onSubmit,
  transaction,
}: {
  categories: CategoryDto[];
  disabled: boolean;
  onCancel: () => void;
  onReverse: () => void;
  onSubmit: (input: TransactionAdjustmentInput) => Promise<void>;
  transaction: TransactionDto;
}) {
  /** Limits category choices to active categories compatible with the original fact. */
  const eligibleCategories = categories.filter(
    (category) => !category.isArchived && category.categoryKind === transaction.entryType,
  );
  /** Identifies split transactions so their corrected allocations are retained and editable. */
  const hasAllocations = transaction.allocations.length > 0;
  /** Converts form values to the typed command input without calculating correction amounts. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const allocations = transaction.allocations.map((_, index) => ({
      categoryId: String(values.get(`allocationCategoryId-${index}`) ?? ""),
      minorUnits: moneyAmountToMinorUnits(
        String(values.get(`allocationAmount-${index}`) ?? ""),
        transaction.currency,
      ),
    }));
    void onSubmit({
      transactionId: transaction.id,
      adjustedMinorUnits: moneyAmountToMinorUnits(
        String(values.get("adjustedAmount") ?? ""),
        transaction.currency,
      ),
      categoryId: hasAllocations ? null : String(values.get("adjustmentCategoryId") ?? "") || null,
      payee: String(values.get("adjustmentPayee") ?? "") || null,
      description: String(values.get("adjustmentDescription") ?? "") || null,
      notes: String(values.get("adjustmentNotes") ?? "") || null,
      allocations,
      reason: String(values.get("adjustmentReason") ?? ""),
    }).catch(() => undefined);
  }
  return (
    <form className="compact-form transaction-adjustment-form" onSubmit={submit}>
      <h4>Edit transaction</h4>
      <p>Saving creates an immutable correction; it does not overwrite the original transaction.</p>
      <label htmlFor="adjusted-amount">Corrected amount</label>
      <input
        defaultValue={formatMinorAmount(transaction.minorUnits, transaction.currency)}
        id="adjusted-amount"
        inputMode="decimal"
        name="adjustedAmount"
        required
      />
      {hasAllocations ? (
        <fieldset>
          <legend>Corrected category splits</legend>
          {transaction.allocations.map((allocation, index) => (
            <div className="split-row" key={allocation.id}>
              <label htmlFor={`adjustment-allocation-category-${index}`}>Category</label>
              <select
                defaultValue={allocation.categoryId}
                id={`adjustment-allocation-category-${index}`}
                name={`allocationCategoryId-${index}`}
                required
              >
                {eligibleCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <label htmlFor={`adjustment-allocation-amount-${index}`}>Amount</label>
              <input
                defaultValue={formatMinorAmount(allocation.minorUnits, transaction.currency)}
                id={`adjustment-allocation-amount-${index}`}
                inputMode="decimal"
                name={`allocationAmount-${index}`}
                required
              />
            </div>
          ))}
        </fieldset>
      ) : (
        <label htmlFor="adjustment-category">
          Category
          <select
            defaultValue={transaction.categoryId ?? ""}
            id="adjustment-category"
            name="adjustmentCategoryId"
          >
            <option value="">No category</option>
            {eligibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label htmlFor="adjustment-payee">Payee</label>
      <input
        defaultValue={transaction.payee ?? ""}
        id="adjustment-payee"
        maxLength={200}
        name="adjustmentPayee"
      />
      <label htmlFor="adjustment-description">Description</label>
      <input
        defaultValue={transaction.description ?? ""}
        id="adjustment-description"
        maxLength={500}
        name="adjustmentDescription"
      />
      <label htmlFor="adjustment-notes">Notes</label>
      <textarea
        defaultValue={transaction.notes ?? ""}
        id="adjustment-notes"
        maxLength={4000}
        name="adjustmentNotes"
      />
      <label htmlFor="adjustment-reason">Reason for correction</label>
      <input id="adjustment-reason" maxLength={500} name="adjustmentReason" required />
      <div className="record-actions">
        <button disabled={disabled}>Save correction</button>
        <button className="danger-button" disabled={disabled} onClick={onReverse} type="button">
          Reverse transaction
        </button>
        <button className="secondary-button" disabled={disabled} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
