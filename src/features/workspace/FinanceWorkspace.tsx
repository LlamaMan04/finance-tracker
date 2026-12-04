import { useCallback, useEffect, useState, type FormEvent } from "react";
import type {
  AccountDto,
  AccountUpdateInput,
  BudgetAllocationDto,
  BudgetDto,
  BudgetSummaryDto,
  BudgetUpdateInput,
  CategoryDto,
  FinanceSummaryDto,
  TransactionAllocationInput,
  TransactionEditInput,
  TransactionDto,
  TransactionHistoryInput,
  TransferDto,
} from "../../api/contracts";
import { FinanceCommandClient } from "../../api/commandClient";
import { AppShell } from "../../components/AppShell";
import type { WorkspaceScreen } from "../../components/SidebarNav";
import { AccountsScreen } from "../accounts/AccountsScreen";
import { BudgetsScreen } from "../budgets/BudgetsScreen";
import { CategoriesScreen } from "../categories/CategoriesScreen";
import { OverviewScreen } from "../overview/OverviewScreen";
import { SettingsScreen } from "../settings/SettingsScreen";
import { TransactionsScreen } from "../transactions/TransactionsScreen";
import { ErrorNotice } from "../../components/ErrorNotice";
import { useThemePreference } from "../../state/useThemePreference";

/** Reuses the narrow, typed Tauri client without storing protected values elsewhere. */
const commandClient = new FinanceCommandClient();

/** Defines the protected controls supplied by the profile/session shell. */
interface FinanceWorkspaceProps {
  profileId: string;
  isWorking: boolean;
  onLock: () => void;
  onSwitchProfile: () => void;
}

/** Holds exactly the fields required by the transaction screen before command-boundary conversion. */
type TransactionFormInput = Record<string, string | TransactionAllocationInput[]>;

/** Owns shared protected workspace data while screens own their presentation and transient forms. */
export function FinanceWorkspace({
  profileId,
  isWorking,
  onLock,
  onSwitchProfile,
}: FinanceWorkspaceProps) {
  /** Owns the active profile's non-sensitive theme choice while its workspace is mounted. */
  const { themePreset, setThemePreset } = useThemePreference(profileId);
  const [activeScreen, setActiveScreen] = useState<WorkspaceScreen>("overview");
  const [budgets, setBudgets] = useState<BudgetDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [accounts, setAccounts] = useState<AccountDto[]>([]);
  const [budgetAllocations, setBudgetAllocations] = useState<BudgetAllocationDto[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinanceSummaryDto | null>(null);
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummaryDto | null>(null);
  const [historyTransactions, setHistoryTransactions] = useState<TransactionDto[]>([]);
  const [historyTotalCount, setHistoryTotalCount] = useState(0);
  const [historyRequest, setHistoryRequest] = useState<TransactionHistoryInput>({
    startsOn: null,
    endsOn: null,
    accountId: null,
    budgetId: null,
    categoryId: null,
    entryType: null,
    search: null,
    page: 0,
    pageSize: 20,
  });
  /** Holds the selected account independently from global navigation. */
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  /** Holds the server-filtered transaction page for the account detail view. */
  const [accountTransactions, setAccountTransactions] = useState<TransactionDto[]>([]);
  /** Holds the account-detail count used by its pagination controls. */
  const [accountTransactionTotalCount, setAccountTransactionTotalCount] = useState(0);
  /** Keeps account-detail history filters separate from the global transactions page. */
  const [accountHistoryRequest, setAccountHistoryRequest] = useState<TransactionHistoryInput>({
    startsOn: null,
    endsOn: null,
    accountId: null,
    budgetId: null,
    categoryId: null,
    entryType: null,
    search: null,
    page: 0,
    pageSize: 20,
  });
  /** Holds the selected budget and its server-filtered transaction page. */
  const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);
  const [budgetTransactions, setBudgetTransactions] = useState<TransactionDto[]>([]);
  const [budgetTransactionTotalCount, setBudgetTransactionTotalCount] = useState(0);
  /** Keeps budget-detail history filters separate from the account and global views. */
  const [budgetHistoryRequest, setBudgetHistoryRequest] = useState<TransactionHistoryInput>({
    startsOn: null,
    endsOn: null,
    accountId: null,
    budgetId: null,
    categoryId: null,
    entryType: null,
    search: null,
    page: 0,
    pageSize: 20,
  });
  const [lastRecordedTransaction, setLastRecordedTransaction] = useState<TransactionDto | null>(
    null,
  );
  const [lastRecordedTransfer, setLastRecordedTransfer] = useState<TransferDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  /** Reloads the protected reference data and active history query after an approved mutation. */
  const refresh = useCallback(async () => {
    const [
      nextBudgets,
      nextCategories,
      nextAccounts,
      nextAllocations,
      nextHistory,
      nextSummary,
      nextAccountHistory,
      nextBudgetHistory,
    ] = await Promise.all([
      commandClient.listBudgets(),
      commandClient.listCategories(),
      commandClient.listAccounts(),
      commandClient.listBudgetAllocations(),
      commandClient.listTransactions(historyRequest),
      commandClient.getFinanceSummary(),
      accountHistoryRequest.accountId === null
        ? Promise.resolve(null)
        : commandClient.listTransactions(accountHistoryRequest),
      budgetHistoryRequest.budgetId === null
        ? Promise.resolve(null)
        : commandClient.listTransactions(budgetHistoryRequest),
    ]);
    setBudgets(nextBudgets);
    setCategories(nextCategories);
    setAccounts(nextAccounts);
    setBudgetAllocations(nextAllocations);
    setHistoryTransactions(nextHistory.transactions);
    setHistoryTotalCount(nextHistory.totalCount);
    setFinanceSummary(nextSummary);
    if (nextAccountHistory !== null) {
      setAccountTransactions(nextAccountHistory.transactions);
      setAccountTransactionTotalCount(nextAccountHistory.totalCount);
    }
    if (nextBudgetHistory !== null) {
      setBudgetTransactions(nextBudgetHistory.transactions);
      setBudgetTransactionTotalCount(nextBudgetHistory.totalCount);
    }
  }, [accountHistoryRequest, budgetHistoryRequest, historyRequest]);

  /** Loads a new Rust-authoritative history page without reproducing filtering in React. */
  async function loadHistory(request: TransactionHistoryInput) {
    const history = await commandClient.listTransactions(request);
    setHistoryRequest(request);
    setHistoryTransactions(history.transactions);
    setHistoryTotalCount(history.totalCount);
  }
  /** Loads protected account history through the backend account filter. */
  async function loadAccountHistory(request: TransactionHistoryInput) {
    const history = await commandClient.listTransactions(request);
    setAccountHistoryRequest(request);
    setAccountTransactions(history.transactions);
    setAccountTransactionTotalCount(history.totalCount);
  }
  /** Loads protected budget history through the backend budget filter. */
  async function loadBudgetHistory(request: TransactionHistoryInput) {
    const history = await commandClient.listTransactions(request);
    setBudgetHistoryRequest(request);
    setBudgetTransactions(history.transactions);
    setBudgetTransactionTotalCount(history.totalCount);
  }
  /** Starts a selected account at the first page of its own filtered history. */
  function selectAccount(accountId: string) {
    const request = { ...accountHistoryRequest, accountId, page: 0 };
    setSelectedAccountId(accountId);
    void loadAccountHistory(request).catch(() =>
      setErrorMessage("The operation could not be completed."),
    );
  }
  /** Starts a selected budget at the first page of its associated transaction history. */
  function selectBudget(budgetId: string) {
    const request = { ...budgetHistoryRequest, budgetId, page: 0 };
    setSelectedBudgetId(budgetId);
    void loadBudgetHistory(request).catch(() =>
      setErrorMessage("The operation could not be completed."),
    );
  }

  useEffect(() => {
    void refresh().catch(() => setErrorMessage("The operation could not be completed."));
  }, [refresh]);

  /** Performs one protected mutation and refreshes visible data only after it succeeds. */
  async function mutate<T>(operation: () => Promise<T>): Promise<T> {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const result = await operation();
      await refresh();
      return result;
    } catch {
      setErrorMessage("The supplied value is invalid or the operation could not be completed.");
      throw new Error("Protected mutation failed.");
    } finally {
      setIsSaving(false);
    }
  }

  /** Creates a budget from a short form and clears it after the backend accepts the request. */
  function submitBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void mutate(async () => {
      await commandClient.createBudget({
        name: String(values.get("budgetName") ?? ""),
        currency: String(values.get("budgetCurrency") ?? ""),
      });
      form.reset();
    }).catch(() => undefined);
  }
  /** Creates a category while Rust remains the source of validation truth. */
  function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void mutate(async () => {
      await commandClient.createCategory({
        name: String(values.get("categoryName") ?? ""),
        categoryKind: String(values.get("categoryKind") ?? "") as "income" | "expense",
        color: String(values.get("categoryColor") ?? "") || null,
        sortOrder: Number(values.get("categorySort") ?? 0),
      });
      form.reset();
    }).catch(() => undefined);
  }
  /** Creates an account while Rust converts its plain-decimal opening amount exactly. */
  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void mutate(async () => {
      await commandClient.createAccount({
        name: String(values.get("accountName") ?? ""),
        accountType: String(values.get("accountType") ?? "") as AccountDto["accountType"],
        currency: String(values.get("accountCurrency") ?? ""),
        openingAmount: String(values.get("openingAmount") ?? ""),
      });
      form.reset();
    }).catch(() => undefined);
  }
  /** Creates or replaces a category plan for one exact inclusive period. */
  function submitAllocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void mutate(async () => {
      await commandClient.upsertBudgetAllocation({
        budgetId: String(values.get("allocationBudgetId") ?? ""),
        categoryId: String(values.get("allocationCategoryId") ?? ""),
        periodStartsOn: String(values.get("allocationPeriodStartsOn") ?? ""),
        periodEndsOn: String(values.get("allocationPeriodEndsOn") ?? ""),
        plannedAmount: String(values.get("allocationPlannedAmount") ?? ""),
        currency:
          budgets.find((budget) => budget.id === String(values.get("allocationBudgetId") ?? ""))
            ?.currency ?? "USD",
        notes: String(values.get("allocationNotes") ?? "") || null,
      });
      form.reset();
    }).catch(() => undefined);
  }
  /** Requests a selected-period budget result without moving arithmetic to the frontend. */
  function submitBudgetSummary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setErrorMessage(null);
    void commandClient
      .getBudgetSummary({
        budgetId: String(values.get("summaryBudgetId") ?? ""),
        periodStartsOn: String(values.get("summaryPeriodStartsOn") ?? ""),
        periodEndsOn: String(values.get("summaryPeriodEndsOn") ?? ""),
      })
      .then(setBudgetSummary)
      .catch(() =>
        setErrorMessage("The supplied value is invalid or the operation could not be completed."),
      );
  }
  /** Converts temporary transaction-form state into the narrow typed command input. */
  async function createTransaction(input: TransactionFormInput) {
    const transaction = await mutate(async () =>
      commandClient.createTransaction({
        accountId: String(input.accountId),
        budgetId: String(input.budgetId) || null,
        categoryId: String(input.categoryId) || null,
        entryType: String(input.entryType) as "income" | "expense",
        amount: String(input.amount),
        currency: String(input.currency),
        occurredOn: String(input.occurredOn),
        payee: String(input.payee) || null,
        description: String(input.description) || null,
        notes: String(input.notes) || null,
        allocations: (input.allocations as TransactionAllocationInput[]).map((allocation) => ({
          ...allocation,
          amount: allocation.amount,
        })),
      }),
    );
    setLastRecordedTransaction(transaction);
    setLastRecordedTransfer(null);
  }
  /** Records a reviewed paired transfer only after an explicit confirmation. */
  function submitTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (!window.confirm("Record this transfer? It creates immutable entries in both accounts."))
      return;
    void mutate(async () => {
      const transfer = await commandClient.createTransfer({
        sourceAccountId: String(values.get("transferSourceAccountId") ?? ""),
        destinationAccountId: String(values.get("transferDestinationAccountId") ?? ""),
        amount: String(values.get("transferAmount") ?? ""),
        currency: String(values.get("transferCurrency") ?? ""),
        occurredOn: String(values.get("transferOccurredOn") ?? ""),
      });
      setLastRecordedTransfer(transfer);
      setLastRecordedTransaction(null);
      form.reset();
    }).catch(() => undefined);
  }
  /** Removes a transaction from effective history while Rust retains its immutable audit record. */
  function reverseTransaction(transaction: TransactionDto) {
    if (window.confirm("Remove this transaction from your history?"))
      void mutate(() => commandClient.reverseTransaction(transaction.id)).catch(() => undefined);
  }
  /** Saves replacement transaction values before refreshing the account detail data. */
  async function editTransaction(input: TransactionEditInput) {
    await mutate(() => commandClient.editTransaction(input));
  }
  /** Keeps archival confirmation close to the action that changes future availability. */
  function confirmArchive(label: string, archive: () => Promise<void>) {
    if (window.confirm(`Archive ${label}? Historical records will be retained.`))
      void mutate(archive).catch(() => undefined);
  }
  /** Updates budget display metadata from the selected-budget dialog. */
  async function editBudget(input: BudgetUpdateInput) {
    await mutate(() => commandClient.updateBudget(input));
  }
  /** Edits category display fields through existing Rust validation. */
  function editCategory(category: CategoryDto) {
    const name = window.prompt("Category name", category.name);
    const categoryKind = window.prompt("Category kind: income or expense", category.categoryKind);
    const color = window.prompt("Color label (optional)", category.color ?? "");
    const sortOrder = window.prompt("Sort order", String(category.sortOrder));
    if (name !== null && categoryKind !== null && color !== null && sortOrder !== null)
      void mutate(() =>
        commandClient.updateCategory({
          id: category.id,
          name,
          categoryKind: categoryKind as "income" | "expense",
          color: color || null,
          sortOrder: Number(sortOrder),
        }),
      ).catch(() => undefined);
  }
  /** Updates account display metadata from the account-detail modal. */
  async function editAccount(input: AccountUpdateInput) {
    await mutate(() => commandClient.updateAccount(input));
  }

  const disabled = isWorking || isSaving;
  const activityMessage = lastRecordedTransaction
    ? `Recorded ${lastRecordedTransaction.entryType} of ${lastRecordedTransaction.amount.formattedAmount} on ${lastRecordedTransaction.occurredOn}.`
    : lastRecordedTransfer
      ? `Transferred ${lastRecordedTransfer.destinationTransaction.amount.formattedAmount} on ${lastRecordedTransfer.destinationTransaction.occurredOn}.`
      : null;
  const screen =
    activeScreen === "overview" ? (
      <OverviewScreen
        accounts={accounts}
        budgets={budgets}
        categories={categories}
        financeSummary={financeSummary}
        onNavigate={setActiveScreen}
        transactions={historyTransactions}
      />
    ) : activeScreen === "transactions" ? (
      <TransactionsScreen
        accounts={accounts}
        budgets={budgets}
        categories={categories}
        disabled={disabled}
        lastRecordedMessage={activityMessage}
        onCreateTransaction={createTransaction}
        onFilterHistory={(request) =>
          void loadHistory(request).catch(() =>
            setErrorMessage("The operation could not be completed."),
          )
        }
        onNextPage={() =>
          void loadHistory({ ...historyRequest, page: historyRequest.page + 1 }).catch(() =>
            setErrorMessage("The operation could not be completed."),
          )
        }
        onPreviousPage={() =>
          void loadHistory({ ...historyRequest, page: historyRequest.page - 1 }).catch(() =>
            setErrorMessage("The operation could not be completed."),
          )
        }
        onReverse={reverseTransaction}
        onSubmitTransfer={submitTransfer}
        request={historyRequest}
        totalCount={historyTotalCount}
        transactions={historyTransactions}
      />
    ) : activeScreen === "budgets" ? (
      <BudgetsScreen
        allocations={budgetAllocations}
        budgets={budgets}
        categories={categories}
        disabled={disabled}
        onAdjustTransaction={editTransaction}
        onArchive={(budget) =>
          confirmArchive(budget.name, () => commandClient.archiveBudget(budget.id))
        }
        onBack={() => setSelectedBudgetId(null)}
        onEdit={editBudget}
        onNextTransactionPage={() =>
          void loadBudgetHistory({
            ...budgetHistoryRequest,
            page: budgetHistoryRequest.page + 1,
          }).catch(() => setErrorMessage("The operation could not be completed."))
        }
        onPreviousTransactionPage={() =>
          void loadBudgetHistory({
            ...budgetHistoryRequest,
            page: budgetHistoryRequest.page - 1,
          }).catch(() => setErrorMessage("The operation could not be completed."))
        }
        onRemoveAllocation={(allocation) =>
          confirmArchive("this plan", () => commandClient.removeBudgetAllocation(allocation.id))
        }
        onReverseTransaction={reverseTransaction}
        onSelectBudget={selectBudget}
        onSubmitAllocation={submitAllocation}
        onSubmitBudget={submitBudget}
        onSubmitSummary={submitBudgetSummary}
        selectedBudgetId={selectedBudgetId}
        summary={budgetSummary}
        transactionPage={budgetHistoryRequest.page}
        transactionTotalCount={budgetTransactionTotalCount}
        transactions={budgetTransactions}
      />
    ) : activeScreen === "accounts" ? (
      <AccountsScreen
        accounts={accounts}
        balances={financeSummary?.accountBalances ?? []}
        budgets={budgets}
        categories={categories}
        disabled={disabled}
        onAdjustTransaction={editTransaction}
        onCreateTransaction={createTransaction}
        onBack={() => setSelectedAccountId(null)}
        onEditAccount={editAccount}
        onNextTransactionPage={() =>
          void loadAccountHistory({
            ...accountHistoryRequest,
            page: accountHistoryRequest.page + 1,
          }).catch(() => setErrorMessage("The operation could not be completed."))
        }
        onPreviousTransactionPage={() =>
          void loadAccountHistory({
            ...accountHistoryRequest,
            page: accountHistoryRequest.page - 1,
          }).catch(() => setErrorMessage("The operation could not be completed."))
        }
        onReverseTransaction={reverseTransaction}
        onSelectAccount={selectAccount}
        onSubmit={submitAccount}
        selectedAccountId={selectedAccountId}
        transactionPage={accountHistoryRequest.page}
        transactionTotalCount={accountTransactionTotalCount}
        transactions={accountTransactions}
      />
    ) : activeScreen === "categories" ? (
      <CategoriesScreen
        categories={categories}
        disabled={disabled}
        onArchive={(category) =>
          confirmArchive(category.name, () => commandClient.archiveCategory(category.id))
        }
        onEdit={editCategory}
        onSubmit={submitCategory}
      />
    ) : (
      <SettingsScreen onThemePresetChange={setThemePreset} themePreset={themePreset} />
    );
  return (
    <AppShell
      activeScreen={activeScreen}
      isWorking={disabled}
      onLock={onLock}
      onScreenChange={setActiveScreen}
      onSwitchProfile={onSwitchProfile}
      profileId={profileId}
    >
      <ErrorNotice message={errorMessage} />
      {screen}
    </AppShell>
  );
}
