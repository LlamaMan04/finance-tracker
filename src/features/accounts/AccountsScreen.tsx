import type { FormEvent } from "react";
import type { AccountDto } from "../../api/contracts";
import { AccountForm } from "./AccountForm";
import { AccountList } from "./AccountList";

/** Groups account setup and account maintenance into one focused screen. */
export function AccountsScreen({
  accounts,
  disabled,
  onArchive,
  onEdit,
  onSubmit,
}: {
  accounts: AccountDto[];
  disabled: boolean;
  onArchive: (account: AccountDto) => void;
  onEdit: (account: AccountDto) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section aria-labelledby="accounts-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">Money locations</p>
          <h2 id="accounts-heading">Accounts</h2>
          <p>Create and maintain the accounts that hold your balances.</p>
        </div>
      </div>
      <div className="screen-grid">
        <AccountForm disabled={disabled} onSubmit={onSubmit} />
        <section className="content-card" aria-labelledby="account-list-heading">
          <h3 id="account-list-heading">Your accounts</h3>
          <AccountList
            accounts={accounts}
            disabled={disabled}
            onArchive={onArchive}
            onEdit={onEdit}
          />
        </section>
      </div>
    </section>
  );
}
