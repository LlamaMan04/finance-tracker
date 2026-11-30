//! Response-boundary conversion from internal minor units to safe money DTOs.

use crate::application::ApplicationError;
use crate::application::contracts::MoneyDto;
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
}

#[cfg(test)]
mod tests {
    use super::MoneyResponseMapper;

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
}
