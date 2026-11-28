import type { FormEvent } from "react";

/** Captures one account setup request without retaining values after submit. */
export function AccountForm({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="form-card" onSubmit={onSubmit}>
      <h3>Add account</h3>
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
      <label htmlFor="opening-minor-units">Opening balance (minor units)</label>
      <input
        defaultValue="0"
        id="opening-minor-units"
        inputMode="numeric"
        name="openingMinorUnits"
        required
      />
      <button disabled={disabled}>Create account</button>
    </form>
  );
}
