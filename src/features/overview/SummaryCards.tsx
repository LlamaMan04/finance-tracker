import type { FinanceSummaryDto } from "../../api/contracts";

/** Renders text-first account and income/expense summaries returned directly from Rust. */
export function SummaryCards({ summary }: { summary: FinanceSummaryDto | null }) {
  if (summary === null) return <p>Loading protected calculations…</p>;

  return (
    <div className="summary-grid">
      <section className="summary-card" aria-labelledby="cash-heading">
        <h3 id="cash-heading">Account balances</h3>
        {summary.accountBalances.length === 0 ? (
          <p>No accounts yet.</p>
        ) : (
          <ul className="record-list">
            {summary.accountBalances.map((account) => (
              <li key={account.accountId}>
                <span>{account.accountName}</span>
                <span>
                  {account.balanceMinorUnits} {account.currency}
                  {account.isArchived ? " · archived" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="summary-card" aria-labelledby="activity-heading">
        <h3 id="activity-heading">Income and expenses</h3>
        {summary.currencyTotals.length === 0 ? (
          <p>No income or expense activity yet.</p>
        ) : (
          <ul className="record-list">
            {summary.currencyTotals.map((totals) => (
              <li key={totals.currency}>
                <span>{totals.currency}</span>
                <span>
                  Income {totals.incomeMinorUnits} · Expenses {totals.expenseMinorUnits}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
