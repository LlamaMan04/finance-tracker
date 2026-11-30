import type { FormEvent } from "react";
import type { AccountDto } from "../../api/contracts";

/** Captures an atomic transfer request separately from income and expense entry. */
export function TransferForm({
  accounts,
  disabled,
  onSubmit,
}: {
  accounts: AccountDto[];
  disabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  return (
    <section className="content-card" aria-labelledby="transfer-heading">
      <h3 id="transfer-heading">Transfer between accounts</h3>
      <p>Transfers do not count as income, expenses, or budget activity.</p>
      <form className="compact-form" onSubmit={onSubmit}>
        <label htmlFor="transfer-source-account">From account</label>
        <select id="transfer-source-account" name="transferSourceAccountId" required>
          <option value="">Choose the source account</option>
          {activeAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.currency})
            </option>
          ))}
        </select>
        <label htmlFor="transfer-destination-account">To account</label>
        <select id="transfer-destination-account" name="transferDestinationAccountId" required>
          <option value="">Choose the destination account</option>
          {activeAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.currency})
            </option>
          ))}
        </select>
        <label htmlFor="transfer-amount">Amount</label>
        <input
          id="transfer-amount"
          inputMode="decimal"
          name="transferAmount"
          pattern="[0-9]+(\.[0-9]{1,2})?"
          required
        />
        <label htmlFor="transfer-currency">Currency</label>
        <input
          defaultValue="USD"
          id="transfer-currency"
          maxLength={3}
          name="transferCurrency"
          required
        />
        <label htmlFor="transfer-occurred-on">Date</label>
        <input id="transfer-occurred-on" name="transferOccurredOn" required type="date" />
        <button disabled={disabled}>Record transfer</button>
      </form>
    </section>
  );
}
