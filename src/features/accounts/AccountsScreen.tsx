import { useState, type FormEvent, type ReactNode } from "react";
import type {
  AccountBalanceDto,
  AccountDto,
  AccountUpdateInput,
  CategoryDto,
  TransactionAdjustmentInput,
  TransactionDto,
} from "../../api/contracts";
import { AccountDetail } from "./AccountDetail";
import { AccountForm } from "./AccountForm";
import { AccountList } from "./AccountList";

/** Routes between the list-first account screen and the selected account detail screen. */
export function AccountsScreen({
  accounts,
  balances,
  categories,
  disabled,
  onAddTransaction,
  onAdjustTransaction,
  onBack,
  onEditAccount,
  onNextTransactionPage,
  onPreviousTransactionPage,
  onReverseTransaction,
  onSelectAccount,
  onSubmit,
  selectedAccountId,
  transactionPage,
  transactionTotalCount,
  transactions,
}: {
  accounts: AccountDto[];
  balances: AccountBalanceDto[];
  categories: CategoryDto[];
  disabled: boolean;
  onAddTransaction: () => void;
  onAdjustTransaction: (input: TransactionAdjustmentInput) => Promise<void>;
  onBack: () => void;
  onEditAccount: (input: AccountUpdateInput) => Promise<void>;
  onNextTransactionPage: () => void;
  onPreviousTransactionPage: () => void;
  onReverseTransaction: (transaction: TransactionDto) => void;
  onSelectAccount: (accountId: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  selectedAccountId: string | null;
  transactionPage: number;
  transactionTotalCount: number;
  transactions: TransactionDto[];
}) {
  /** Controls the creation dialog while keeping the default screen list-only. */
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  /** Resolves the selected account only when the detail screen is active. */
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId) ?? null;
  /** Reuses the Rust-derived balance displayed by the account detail screen. */
  const selectedBalance = selectedAccount
    ? (balances.find((balance) => balance.accountId === selectedAccount.id) ?? null)
    : null;
  if (selectedAccount)
    return (
      <AccountDetail
        account={selectedAccount}
        balance={selectedBalance}
        categories={categories}
        disabled={disabled}
        onAddTransaction={onAddTransaction}
        onAdjustTransaction={onAdjustTransaction}
        onBack={onBack}
        onEditAccount={onEditAccount}
        onNextPage={onNextTransactionPage}
        onPreviousPage={onPreviousTransactionPage}
        onReverse={onReverseTransaction}
        page={transactionPage}
        totalCount={transactionTotalCount}
        transactions={transactions}
      />
    );
  return (
    <section aria-labelledby="accounts-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Money locations</p>
          <h2 id="accounts-heading">Accounts</h2>
          <p>Select an account to review its current total and transaction history.</p>
        </div>
        <button
          aria-label="Add account"
          className="icon-button"
          disabled={disabled}
          onClick={() => setIsCreatingAccount(true)}
          title="Add account"
          type="button"
        >
          +
        </button>
      </div>
      <section className="content-card" aria-labelledby="account-list-heading">
        <h3 id="account-list-heading">Your accounts</h3>
        <AccountList accounts={accounts} balances={balances} onSelect={onSelectAccount} />
      </section>
      {isCreatingAccount && (
        <Modal title="Add account" onClose={() => setIsCreatingAccount(false)}>
          <AccountForm
            disabled={disabled}
            onCancel={() => setIsCreatingAccount(false)}
            onSubmit={onSubmit}
          />
        </Modal>
      )}
    </section>
  );
}

/** Provides the account-list modal shell without adding protected data to global state. */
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
        aria-labelledby="accounts-modal-heading"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <h3 id="accounts-modal-heading">{title}</h3>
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
