import type {
  AccountDto,
  BudgetDto,
  CategoryDto,
  FinanceSummaryDto,
  TransactionDto,
} from "../../api/contracts";
import { RecentTransactions } from "./RecentTransactions";
import { SummaryCards } from "./SummaryCards";

/** Defines the dashboard-level data already available from the protected workspace. */
interface OverviewScreenProps {
  accounts: AccountDto[];
  budgets: BudgetDto[];
  categories: CategoryDto[];
  financeSummary: FinanceSummaryDto | null;
  onNavigate: (screen: "transactions" | "budgets" | "accounts") => void;
  transactions: TransactionDto[];
}

/** Provides a concise landing view without duplicating the future reporting engine. */
export function OverviewScreen({
  accounts,
  budgets,
  categories,
  financeSummary,
  onNavigate,
  transactions,
}: OverviewScreenProps) {
  return (
    <section aria-labelledby="overview-heading" className="screen-stack">
      <div className="screen-heading">
        <div>
          <p className="eyebrow">At a glance</p>
          <h2 id="overview-heading">Overview</h2>
          <p>Review your balances, activity, and the next financial action.</p>
        </div>
        <div className="quick-actions" aria-label="Quick actions">
          <button onClick={() => onNavigate("transactions")} type="button">
            Add transaction
          </button>
          <button className="secondary-button" onClick={() => onNavigate("budgets")} type="button">
            Review budgets
          </button>
        </div>
      </div>
      <SummaryCards summary={financeSummary} />
      <section className="content-card" aria-labelledby="setup-heading">
        <h3 id="setup-heading">Workspace setup</h3>
        <p>
          {budgets.filter((budget) => !budget.isArchived).length} active budgets ·{" "}
          {accounts.filter((account) => !account.isArchived).length} active accounts ·{" "}
          {categories.filter((category) => !category.isArchived).length} active categories.
        </p>
        <button className="secondary-button" onClick={() => onNavigate("accounts")} type="button">
          Manage accounts
        </button>
      </section>
      <section className="content-card" aria-labelledby="recent-heading">
        <h3 id="recent-heading">Recent transactions</h3>
        <RecentTransactions
          accounts={accounts}
          categories={categories}
          transactions={transactions}
        />
      </section>
    </section>
  );
}
