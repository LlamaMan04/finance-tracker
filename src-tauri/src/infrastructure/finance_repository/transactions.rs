//! Immutable income and expense ledger creation and history reads.

use super::FinanceRepository;
use super::mappers::{load_allocations, transaction_from_row};
use super::validation::{
    new_id, validate_active_account, validate_active_budget, validate_active_category,
    validate_entry_amount, validate_history_entry_type, validate_optional_text,
};
use crate::application::ApplicationError;
use crate::application::contracts::{AllocationDto, TransactionDto, TransactionHistoryPageDto};
use crate::application::use_cases::{TransactionAllocationRequest, TransactionHistoryRequest};
use crate::domain::{AccountId, BudgetId, CategoryId, CurrencyCode, LocalDate, ProfileScope};
use crate::infrastructure::database::Database;
use rusqlite::params;
use std::collections::{BTreeMap, HashSet};

impl FinanceRepository {
    /// Records one immutable income or expense fact after validating all active profile references.
    #[allow(clippy::too_many_arguments)]
    pub fn create_transaction(
        database: &Database,
        scope: &ProfileScope,
        account_id: &str,
        budget_id: Option<&str>,
        category_id: Option<&str>,
        entry_type: &str,
        minor_units: i64,
        currency: &str,
        occurred_on: &str,
        payee: Option<&str>,
        description: Option<&str>,
        notes: Option<&str>,
        allocations: &[TransactionAllocationRequest],
    ) -> Result<TransactionDto, ApplicationError> {
        let account_id = AccountId::parse(account_id)?;
        let budget_id = budget_id.map(BudgetId::parse).transpose()?;
        let category_id = category_id.map(CategoryId::parse).transpose()?;
        let currency = CurrencyCode::parse(currency)?;
        LocalDate::parse(occurred_on)?;
        validate_entry_amount(entry_type, minor_units)?;
        let payee = validate_optional_text(payee, 200)?;
        let description = validate_optional_text(description, 500)?;
        let notes = validate_optional_text(notes, 4_000)?;
        let allocations = validate_allocation_requests(
            allocations,
            category_id.as_ref(),
            entry_type,
            minor_units,
        )?;
        let id = new_id("transaction");

        database.in_transaction(|transaction| {
            validate_active_account(transaction, scope, &account_id, &currency)?;
            validate_active_category(transaction, scope, category_id.as_ref(), entry_type)?;
            validate_active_budget(transaction, scope, budget_id.as_ref(), &currency)?;
            for allocation in &allocations { validate_active_category(transaction, scope, Some(&allocation.category_id), entry_type)?; }
            transaction.execute(
                "INSERT INTO transactions (id, profile_id, account_id, budget_id, category_id, occurred_on, entry_type, minor_units, currency, payee, description, notes, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
                params![id, scope.profile_id().as_str(), account_id.as_str(), budget_id.as_ref().map(|value| value.as_str()), category_id.as_ref().map(|value| value.as_str()), occurred_on, entry_type, minor_units, currency.as_str(), payee, description, notes],
            ).map_err(|_| ApplicationError::conflict())?;
            let allocation_dtos = allocations.iter().map(|allocation| {
                let allocation_id = new_id("allocation");
                transaction.execute(
                    "INSERT INTO transaction_allocations (id, profile_id, transaction_id, category_id, minor_units, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
                    params![allocation_id, scope.profile_id().as_str(), id, allocation.category_id.as_str(), allocation.minor_units],
                ).map_err(|_| ApplicationError::conflict())?;
                Ok(AllocationDto { id: allocation_id, transaction_id: id.clone(), category_id: allocation.category_id.as_str().to_owned(), minor_units: allocation.minor_units.to_string() })
            }).collect::<Result<Vec<_>, ApplicationError>>()?;
            Ok(TransactionDto { id, account_id: account_id.as_str().to_owned(), budget_id: budget_id.as_ref().map(|value| value.as_str().to_owned()), category_id: category_id.as_ref().map(|value| value.as_str().to_owned()), minor_units: minor_units.to_string(), currency: currency.as_str().to_owned(), occurred_on: occurred_on.to_owned(), entry_type: entry_type.to_owned(), payee, description, notes, allocations: allocation_dtos })
        })
    }

    /// Reads a stable page of effective transactions without exposing correction ledger facts.
    pub fn list_transactions(
        database: &Database,
        scope: &ProfileScope,
        request: TransactionHistoryRequest,
    ) -> Result<TransactionHistoryPageDto, ApplicationError> {
        let parsed_starts_on = request.starts_on.as_deref().map(LocalDate::parse).transpose()?;
        let parsed_ends_on = request.ends_on.as_deref().map(LocalDate::parse).transpose()?;
        if parsed_starts_on
            .as_ref()
            .zip(parsed_ends_on.as_ref())
            .is_some_and(|(start, end)| start > end)
        {
            return Err(ApplicationError::validation());
        }
        let account_id = request.account_id.as_deref().map(AccountId::parse).transpose()?;
        let budget_id = request.budget_id.as_deref().map(BudgetId::parse).transpose()?;
        let category_id = request.category_id.as_deref().map(CategoryId::parse).transpose()?;
        let entry_type =
            request.entry_type.as_deref().map(validate_history_entry_type).transpose()?;
        let search = validate_optional_text(request.search.as_deref(), 200)?;
        // Bounds keep a hostile caller from forcing an unbounded protected-database read.
        let page_size = request.page_size.clamp(1, 100);
        database.in_transaction(|transaction| {
            // Correction rows are ledger implementation details. Materialize each original fact first,
            // then filter and page the effective user-facing records so totals stay deterministic.
            let mut statement = transaction.prepare(
                "SELECT id, account_id, budget_id, category_id, minor_units, currency, occurred_on, entry_type, payee, description, notes \
                 FROM transactions WHERE profile_id = ?1 AND entry_type <> 'correction' \
                 ORDER BY occurred_on DESC, id DESC",
            ).map_err(|_| ApplicationError::internal())?;
            let rows = statement.query_map([scope.profile_id().as_str()], transaction_from_row).map_err(|_| ApplicationError::internal())?;
            let originals = rows.collect::<Result<Vec<_>, _>>().map_err(|_| ApplicationError::internal())?;
            drop(statement);
            let mut effective_transactions = Vec::with_capacity(originals.len());
            for original in originals {
                if let Some(effective) = effective_transaction(transaction, scope, original)? {
                    if matches_history_request(
                        &effective,
                        request.starts_on.as_deref(),
                        request.ends_on.as_deref(),
                        account_id.as_ref().map(|value| value.as_str()),
                        budget_id.as_ref().map(|value| value.as_str()),
                        category_id.as_ref().map(|value| value.as_str()),
                        entry_type,
                        search.as_deref(),
                    ) {
                        effective_transactions.push(effective);
                    }
                }
            }
            let total_count = u64::try_from(effective_transactions.len()).map_err(|_| ApplicationError::internal())?;
            let start = usize::try_from(u64::from(request.page) * u64::from(page_size)).map_err(|_| ApplicationError::validation())?;
            let transactions = effective_transactions.into_iter().skip(start).take(page_size as usize).collect();
            Ok(TransactionHistoryPageDto { transactions, total_count, page: request.page, page_size })
        })
    }
}

/// Collapses an original fact and its correction into a single frontend-safe effective transaction.
pub(super) fn effective_transaction(
    transaction: &rusqlite::Transaction<'_>,
    scope: &ProfileScope,
    mut original: TransactionDto,
) -> Result<Option<TransactionDto>, ApplicationError> {
    original.allocations = load_allocations(transaction, scope, &original.id)?;
    let mut statement = transaction
        .prepare(
            "SELECT correction_transaction_id, correction_kind FROM transaction_corrections \
         WHERE profile_id = ?1 AND original_transaction_id = ?2 ORDER BY created_at, id",
        )
        .map_err(|_| ApplicationError::internal())?;
    let links = statement
        .query_map(params![scope.profile_id().as_str(), original.id], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|_| ApplicationError::internal())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|_| ApplicationError::internal())?;
    drop(statement);
    for (correction_id, correction_kind) in links {
        if correction_kind == "reversal" {
            return Ok(None);
        }
        if correction_kind != "adjustment" {
            return Err(ApplicationError::internal());
        }
        let mut correction = transaction.query_row(
            "SELECT id, account_id, budget_id, category_id, minor_units, currency, occurred_on, entry_type, payee, description, notes \
             FROM transactions WHERE profile_id = ?1 AND id = ?2",
            params![scope.profile_id().as_str(), correction_id],
            transaction_from_row,
        ).map_err(|_| ApplicationError::internal())?;
        correction.allocations = load_allocations(transaction, scope, &correction.id)?;
        apply_adjustment(&mut original, &correction)?;
    }
    Ok(Some(original))
}

/// Applies one private immutable adjustment to the effective user-facing transaction state.
fn apply_adjustment(
    transaction: &mut TransactionDto,
    correction: &TransactionDto,
) -> Result<(), ApplicationError> {
    let corrected_amount = transaction
        .minor_units
        .parse::<i64>()
        .map_err(|_| ApplicationError::internal())?
        .checked_add(
            correction.minor_units.parse::<i64>().map_err(|_| ApplicationError::internal())?,
        )
        .ok_or_else(ApplicationError::validation)?;
    let original_was_split = !transaction.allocations.is_empty();
    let effective_allocations = net_allocations(transaction, correction, original_was_split)?;
    transaction.minor_units = corrected_amount.to_string();
    transaction.payee = correction.payee.clone();
    transaction.description = correction.description.clone();
    transaction.notes = correction.notes.clone();
    transaction.category_id = if original_was_split || effective_allocations.len() != 1 {
        None
    } else {
        Some(effective_allocations[0].category_id.clone())
    };
    transaction.allocations =
        if transaction.category_id.is_some() { vec![] } else { effective_allocations };
    Ok(())
}

/// Adds immutable category deltas to the original allocation state without exposing correction IDs.
fn net_allocations(
    original: &TransactionDto,
    correction: &TransactionDto,
    original_was_split: bool,
) -> Result<Vec<AllocationDto>, ApplicationError> {
    let mut amounts = BTreeMap::<String, i64>::new();
    let mut source_ids = BTreeMap::<String, String>::new();
    if original_was_split {
        for allocation in &original.allocations {
            amounts.insert(
                allocation.category_id.clone(),
                allocation.minor_units.parse().map_err(|_| ApplicationError::internal())?,
            );
            source_ids.insert(allocation.category_id.clone(), allocation.id.clone());
        }
    } else if let Some(category_id) = &original.category_id {
        amounts.insert(
            category_id.clone(),
            original.minor_units.parse().map_err(|_| ApplicationError::internal())?,
        );
    }
    for allocation in &correction.allocations {
        let amount =
            allocation.minor_units.parse::<i64>().map_err(|_| ApplicationError::internal())?;
        let current = amounts.get(&allocation.category_id).copied().unwrap_or_default();
        amounts.insert(
            allocation.category_id.clone(),
            current.checked_add(amount).ok_or_else(ApplicationError::validation)?,
        );
    }
    Ok(amounts
        .into_iter()
        .filter(|(_, amount)| *amount != 0)
        .map(|(category_id, minor_units)| AllocationDto {
            id: source_ids
                .remove(&category_id)
                .unwrap_or_else(|| format!("effective:{}:{}", original.id, category_id)),
            transaction_id: original.id.clone(),
            category_id,
            minor_units: minor_units.to_string(),
        })
        .collect())
}

/// Applies history filters after corrections are collapsed, so users only see effective entries.
fn matches_history_request(
    transaction: &TransactionDto,
    starts_on: Option<&str>,
    ends_on: Option<&str>,
    account_id: Option<&str>,
    budget_id: Option<&str>,
    category_id: Option<&str>,
    entry_type: Option<&str>,
    search: Option<&str>,
) -> bool {
    starts_on.is_none_or(|value| transaction.occurred_on.as_str() >= value)
        && ends_on.is_none_or(|value| transaction.occurred_on.as_str() <= value)
        && account_id.is_none_or(|value| transaction.account_id == value)
        && budget_id.is_none_or(|value| transaction.budget_id.as_deref() == Some(value))
        && category_id.is_none_or(|value| {
            transaction.category_id.as_deref() == Some(value)
                || transaction.allocations.iter().any(|allocation| allocation.category_id == value)
        })
        && entry_type.is_none_or(|value| transaction.entry_type == value)
        && search.is_none_or(|value| {
            let value = value.to_lowercase();
            [
                transaction.payee.as_deref(),
                transaction.description.as_deref(),
                transaction.notes.as_deref(),
            ]
            .into_iter()
            .flatten()
            .any(|field| field.to_lowercase().contains(&value))
        })
}

/// Keeps parsed identifiers and exact amounts together after untrusted allocation input is validated.
pub(super) struct ValidatedAllocation {
    pub(super) category_id: CategoryId,
    pub(super) minor_units: i64,
}

/// Validates a complete split before any ledger write so the transaction and its portions commit together.
pub(super) fn validate_allocation_requests(
    allocations: &[TransactionAllocationRequest],
    category_id: Option<&CategoryId>,
    entry_type: &str,
    transaction_minor_units: i64,
) -> Result<Vec<ValidatedAllocation>, ApplicationError> {
    if allocations.is_empty() {
        return Ok(vec![]);
    }
    if category_id.is_some() {
        return Err(ApplicationError::validation());
    }
    let mut category_ids = HashSet::new();
    let mut total = 0_i64;
    let mut validated = Vec::with_capacity(allocations.len());
    for allocation in allocations {
        let category_id = CategoryId::parse(&allocation.category_id)?;
        validate_entry_amount(entry_type, allocation.minor_units)?;
        if !category_ids.insert(category_id.as_str().to_owned()) {
            return Err(ApplicationError::validation());
        }
        total =
            total.checked_add(allocation.minor_units).ok_or_else(ApplicationError::validation)?;
        validated.push(ValidatedAllocation { category_id, minor_units: allocation.minor_units });
    }
    if total != transaction_minor_units {
        return Err(ApplicationError::validation());
    }
    Ok(validated)
}
