import type { FormEvent } from "react";

/** Captures a new account inside the account-creation modal. */
export function AccountForm({
  disabled,
  onCancel,
  onSubmit,
}: {
  disabled: boolean;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="compact-form" onSubmit={onSubmit}>
      <label htmlFor="account-name">Name</label>
      <input id="account-name" maxLength={100} name="accountName" required />
      <label htmlFor="account-type">Type</label>
      <select defaultValue="checking" id="account-type" name="accountType">
        <option value="cash">Cash</option>
        <option value="checking">Checking</option>
        <option value="savings">Savings</option>
        <option value="credit_card">Credit card</option>
        <option value="other">Other</option>
      </select>
      <label htmlFor="account-currency">Currency</label>
      <input
        defaultValue="USD"
        id="account-currency"
        maxLength={3}
        name="accountCurrency"
        required
      />
      <label htmlFor="opening-amount">Opening balance</label>
      <input
        defaultValue="0"
        id="opening-amount"
        inputMode="decimal"
        name="openingAmount"
        pattern="-?[0-9]+(\.[0-9]{1,2})?"
        required
      />
      <div className="record-actions">
        <button disabled={disabled}>Create account</button>
        <button className="secondary-button" disabled={disabled} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
