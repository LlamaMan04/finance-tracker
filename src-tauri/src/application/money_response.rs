//! Response-boundary conversion from internal minor units to safe money DTOs.

use crate::application::ApplicationError;
use crate::application::contracts::{
    AccountBalanceResponseDto, AccountDto, AccountResponseDto, AllocationDto,
    AllocationResponseDto, BudgetAllocationDto, BudgetAllocationResponseDto,
    BudgetCategorySummaryResponseDto, BudgetSummaryDto, BudgetSummaryResponseDto,
    CurrencyTotalsResponseDto, FinanceSummaryDto, FinanceSummaryResponseDto, MoneyDto,
    TransactionDto, TransactionHistoryPageDto, TransactionHistoryPageResponseDto,
    TransactionResponseDto, TransferDto, TransferResponseDto,
};
use crate::domain::{CurrencyCode, Money};

/// Converts exact internal monetary values into the paired TypeScript response representation.
pub struct MoneyResponseMapper;

impl MoneyResponseMapper {
    /// Creates the response DTO from signed minor units and a validated supported currency code.
    pub fn from_minor_units(
        minor_units: i64,
        currency: &str,
    ) -> Result<MoneyDto, ApplicationError> {
        let currency = CurrencyCode::parse(currency)?;
        Money::new(minor_units, currency).to_dto()
    }

    /// Converts an internal account record to its response-only representation.
    pub fn account(account: AccountDto) -> Result<AccountResponseDto, ApplicationError> {
        Ok(AccountResponseDto {
            opening_balance: Self::from_string(&account.opening_minor_units, &account.currency)?,
            id: account.id,
            name: account.name,
            account_type: account.account_type,
            currency: account.currency,
            is_archived: account.is_archived,
        })
    }

    /// Converts a complete finance summary without leaking any minor-unit strings.
    pub fn finance_summary(
        summary: FinanceSummaryDto,
    ) -> Result<FinanceSummaryResponseDto, ApplicationError> {
        let account_balances = summary
            .account_balances
            .into_iter()
            .map(|balance| {
                Ok(AccountBalanceResponseDto {
                    balance: Self::from_string(&balance.balance_minor_units, &balance.currency)?,
                    account_id: balance.account_id,
                    account_name: balance.account_name,
                    currency: balance.currency,
                    is_archived: balance.is_archived,
                })
            })
            .collect::<Result<Vec<_>, ApplicationError>>()?;
        let currency_totals = summary
            .currency_totals
            .into_iter()
            .map(|totals| {
                Ok(CurrencyTotalsResponseDto {
                    income: Self::from_string(&totals.income_minor_units, &totals.currency)?,
                    expense: Self::from_string(&totals.expense_minor_units, &totals.currency)?,
                    currency: totals.currency,
                })
            })
            .collect::<Result<Vec<_>, ApplicationError>>()?;
        Ok(FinanceSummaryResponseDto { account_balances, currency_totals })
    }

    /// Converts one budget plan using the currency owned by its parent budget.
    pub fn budget_allocation(
        allocation: BudgetAllocationDto,
        currency: &str,
    ) -> Result<BudgetAllocationResponseDto, ApplicationError> {
        Ok(BudgetAllocationResponseDto {
            planned: Self::from_string(&allocation.planned_minor_units, currency)?,
            id: allocation.id,
            budget_id: allocation.budget_id,
            category_id: allocation.category_id,
            period_starts_on: allocation.period_starts_on,
            period_ends_on: allocation.period_ends_on,
            notes: allocation.notes,
        })
    }

    /// Converts budget totals and category results using their shared budget currency.
    pub fn budget_summary(
        summary: BudgetSummaryDto,
    ) -> Result<BudgetSummaryResponseDto, ApplicationError> {
        let categories = summary
            .categories
            .into_iter()
            .map(|category| {
                Ok(BudgetCategorySummaryResponseDto {
                    planned: Self::from_string(&category.planned_minor_units, &summary.currency)?,
                    actual: Self::from_string(&category.actual_minor_units, &summary.currency)?,
                    remaining: Self::from_string(
                        &category.remaining_minor_units,
                        &summary.currency,
                    )?,
                    category_id: category.category_id,
                    category_name: category.category_name,
                    category_kind: category.category_kind,
                })
            })
            .collect::<Result<Vec<_>, ApplicationError>>()?;
        Ok(BudgetSummaryResponseDto {
            planned: Self::from_string(&summary.planned_minor_units, &summary.currency)?,
            actual: Self::from_string(&summary.actual_minor_units, &summary.currency)?,
            remaining: Self::from_string(&summary.remaining_minor_units, &summary.currency)?,
            budget_id: summary.budget_id,
            currency: summary.currency,
            period_starts_on: summary.period_starts_on,
            period_ends_on: summary.period_ends_on,
            categories,
        })
    }

    /// Converts one user-facing transaction and each of its category allocations.
    pub fn transaction(
        transaction: TransactionDto,
    ) -> Result<TransactionResponseDto, ApplicationError> {
        let allocations = transaction
            .allocations
            .into_iter()
            .map(|allocation| Self::allocation(allocation, &transaction.currency))
            .collect::<Result<Vec<_>, _>>()?;
        Ok(TransactionResponseDto {
            amount: Self::from_string(&transaction.minor_units, &transaction.currency)?,
            id: transaction.id,
            account_id: transaction.account_id,
            budget_id: transaction.budget_id,
            category_id: transaction.category_id,
            currency: transaction.currency,
            occurred_on: transaction.occurred_on,
            entry_type: transaction.entry_type,
            payee: transaction.payee,
            description: transaction.description,
            notes: transaction.notes,
            allocations,
        })
    }

    /// Converts a transaction history page while preserving its pagination metadata.
    pub fn transaction_history(
        page: TransactionHistoryPageDto,
    ) -> Result<TransactionHistoryPageResponseDto, ApplicationError> {
        Ok(TransactionHistoryPageResponseDto {
            transactions: page
                .transactions
                .into_iter()
                .map(Self::transaction)
                .collect::<Result<Vec<_>, _>>()?,
            total_count: page.total_count,
            page: page.page,
            page_size: page.page_size,
        })
    }

    /// Converts both linked transfer facts through the transaction response mapper.
    pub fn transfer(transfer: TransferDto) -> Result<TransferResponseDto, ApplicationError> {
        Ok(TransferResponseDto {
            source_transaction: Self::transaction(transfer.source_transaction)?,
            destination_transaction: Self::transaction(transfer.destination_transaction)?,
        })
    }

    /// Converts a repository-authored minor-unit string after validating its integer form.
    fn from_string(minor_units: &str, currency: &str) -> Result<MoneyDto, ApplicationError> {
        let minor_units = minor_units.parse::<i64>().map_err(|_| ApplicationError::internal())?;
        Self::from_minor_units(minor_units, currency)
    }

    /// Converts one transaction allocation in the transaction's shared currency.
    fn allocation(
        allocation: AllocationDto,
        currency: &str,
    ) -> Result<AllocationResponseDto, ApplicationError> {
        Ok(AllocationResponseDto {
            amount: Self::from_string(&allocation.minor_units, currency)?,
            id: allocation.id,
            transaction_id: allocation.transaction_id,
            category_id: allocation.category_id,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::MoneyResponseMapper;
    use crate::application::contracts::TransactionDto;

    #[test]
    fn maps_internal_minor_units_to_both_response_forms() {
        let amount =
            MoneyResponseMapper::from_minor_units(-1_234, "USD").expect("USD is supported");

        assert_eq!(amount.amount, "-12.34");
        assert_eq!(amount.formatted_amount, "-$12.34");
    }

    #[test]
    fn rejects_a_currency_without_a_supported_response_format() {
        assert!(MoneyResponseMapper::from_minor_units(100, "SEK").is_err());
    }

    #[test]
    fn transaction_responses_omit_internal_minor_units() {
        let response = MoneyResponseMapper::transaction(TransactionDto {
            id: "transaction-1".to_owned(),
            account_id: "account-1".to_owned(),
            budget_id: None,
            category_id: None,
            minor_units: "-1234".to_owned(),
            currency: "USD".to_owned(),
            occurred_on: "2026-12-04".to_owned(),
            entry_type: "expense".to_owned(),
            payee: None,
            description: None,
            notes: None,
            allocations: vec![],
        })
        .expect("transaction maps");
        let serialized = serde_json::to_value(response).expect("response serializes");

        assert_eq!(serialized["amount"]["amount"], "-12.34");
        assert_eq!(serialized["amount"]["formattedAmount"], "-$12.34");
        assert!(serialized.get("minorUnits").is_none());
    }
}
