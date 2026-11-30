use crate::application::ApplicationError;
use serde::Serialize;

/// Represents a validated three-letter ISO-style currency code.
#[derive(Clone, Debug, Eq, PartialEq, Hash, Serialize)]
#[serde(transparent)]
pub struct CurrencyCode(String);

impl CurrencyCode {
    /// Validates an uppercase three-letter currency code without silently normalizing input.
    pub fn parse(value: &str) -> Result<Self, ApplicationError> {
        let is_valid =
            value.len() == 3 && value.bytes().all(|character| character.is_ascii_uppercase());

        if !is_valid {
            return Err(ApplicationError::validation());
        }

        Ok(Self(value.to_owned()))
    }

    /// Returns the canonical code for display or persistence adapters.
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// Returns the supported currency's number of decimal places for exact input conversion.
    pub fn fraction_digits(&self) -> Result<u32, ApplicationError> {
        let digits = match self.as_str() {
            "USD" | "CAD" | "AUD" | "NZD" | "EUR" | "GBP" | "CHF" | "CNY" | "INR" | "BRL"
            | "MXN" => 2,
            "JPY" | "KRW" => 0,
            "BHD" | "KWD" | "OMR" => 3,
            _ => return Err(ApplicationError::validation()),
        };

        Ok(digits)
    }
}

/// Stores money as signed minor units, never as a floating-point value.
#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct Money {
    minor_units: i64,
    currency: CurrencyCode,
}

impl Money {
    /// Creates an exact integer money amount in the supplied currency.
    pub fn new(minor_units: i64, currency: CurrencyCode) -> Self {
        Self { minor_units, currency }
    }

    /// Parses an exact plain-decimal amount without passing through floating-point arithmetic.
    pub fn parse_decimal(value: &str, currency: CurrencyCode) -> Result<Self, ApplicationError> {
        let fraction_digits = currency.fraction_digits()? as usize;
        let bytes = value.as_bytes();
        let (is_negative, digits) = match bytes.first() {
            Some(b'-') => (true, &bytes[1..]),
            _ => (false, bytes),
        };
        let Some(decimal_index) = digits.iter().position(|character| *character == b'.') else {
            return Self::parse_decimal_parts(
                is_negative,
                digits,
                &[],
                false,
                fraction_digits,
                currency,
            );
        };
        let whole = &digits[..decimal_index];
        let fraction = &digits[decimal_index + 1..];

        Self::parse_decimal_parts(is_negative, whole, fraction, true, fraction_digits, currency)
    }

    /// Converts validated whole and fractional ASCII digits to their exact integer minor units.
    fn parse_decimal_parts(
        is_negative: bool,
        whole: &[u8],
        fraction: &[u8],
        has_decimal: bool,
        fraction_digits: usize,
        currency: CurrencyCode,
    ) -> Result<Self, ApplicationError> {
        if whole.is_empty()
            || (has_decimal && fraction.is_empty())
            || !whole.iter().chain(fraction).all(u8::is_ascii_digit)
            || fraction.len() > fraction_digits
        {
            return Err(ApplicationError::validation());
        }

        let mut minor_units = parse_digits(whole)?;
        for _ in 0..fraction_digits {
            minor_units = minor_units.checked_mul(10).ok_or_else(ApplicationError::validation)?;
        }
        let mut fractional_minor_units = parse_digits(fraction)?;
        for _ in fraction.len()..fraction_digits {
            // Missing fractional places are exact trailing zeroes, not a rounding operation.
            fractional_minor_units =
                fractional_minor_units.checked_mul(10).ok_or_else(ApplicationError::validation)?;
        }
        minor_units = minor_units
            .checked_add(fractional_minor_units)
            .ok_or_else(ApplicationError::validation)?;
        if is_negative {
            minor_units = minor_units.checked_neg().ok_or_else(ApplicationError::validation)?;
        }

        Ok(Self::new(minor_units, currency))
    }

    /// Returns the exact stored minor-unit amount.
    pub fn minor_units(&self) -> i64 {
        self.minor_units
    }

    /// Returns the currency associated with this amount.
    pub fn currency(&self) -> &CurrencyCode {
        &self.currency
    }

    /// Adds an amount only when both operands use the same currency and do not overflow.
    pub fn checked_add(&self, other: &Self) -> Result<Self, ApplicationError> {
        self.require_matching_currency(other)?;
        let minor_units = self
            .minor_units
            .checked_add(other.minor_units)
            .ok_or_else(ApplicationError::validation)?;

        Ok(Self::new(minor_units, self.currency.clone()))
    }

    /// Subtracts an amount only when both operands use the same currency and do not overflow.
    pub fn checked_sub(&self, other: &Self) -> Result<Self, ApplicationError> {
        self.require_matching_currency(other)?;
        let minor_units = self
            .minor_units
            .checked_sub(other.minor_units)
            .ok_or_else(ApplicationError::validation)?;

        Ok(Self::new(minor_units, self.currency.clone()))
    }

    /// Negates an amount while rejecting the one signed-integer value that cannot be negated.
    pub fn checked_negate(&self) -> Result<Self, ApplicationError> {
        let minor_units =
            self.minor_units.checked_neg().ok_or_else(ApplicationError::validation)?;

        Ok(Self::new(minor_units, self.currency.clone()))
    }

    /// Rejects arithmetic that would combine incompatible currency units.
    fn require_matching_currency(&self, other: &Self) -> Result<(), ApplicationError> {
        if self.currency != other.currency {
            return Err(ApplicationError::validation());
        }

        Ok(())
    }
}

/// Parses non-empty ASCII digits into a signed integer while rejecting overflow.
fn parse_digits(value: &[u8]) -> Result<i64, ApplicationError> {
    value.iter().try_fold(0_i64, |total, digit| {
        total
            .checked_mul(10)
            .and_then(|amount| amount.checked_add(i64::from(digit - b'0')))
            .ok_or_else(ApplicationError::validation)
    })
}

#[cfg(test)]
mod tests {
    use super::{CurrencyCode, Money};
    use crate::application::ErrorCode;

    /// Creates a compact USD fixture for money arithmetic tests.
    fn usd(minor_units: i64) -> Money {
        let currency = CurrencyCode::parse("USD").expect("USD is a valid fixture currency");
        Money::new(minor_units, currency)
    }

    #[test]
    fn adds_exact_minor_units_without_rounding() {
        let total = usd(105).checked_add(&usd(-40)).expect("matching currencies add");

        assert_eq!(total.minor_units(), 65);
        assert_eq!(total.currency().as_str(), "USD");
    }

    #[test]
    fn rejects_cross_currency_arithmetic() {
        let eur = Money::new(100, CurrencyCode::parse("EUR").expect("EUR is valid"));
        let error = usd(100).checked_add(&eur).expect_err("currencies must match");

        assert_eq!(error.code, ErrorCode::Validation);
    }

    #[test]
    fn rejects_overflow_and_unnegatable_minimum() {
        let overflow = usd(i64::MAX).checked_add(&usd(1)).expect_err("addition must not overflow");
        let negation =
            usd(i64::MIN).checked_negate().expect_err("minimum signed value cannot be negated");

        assert_eq!(overflow.code, ErrorCode::Validation);
        assert_eq!(negation.code, ErrorCode::Validation);
    }

    #[test]
    fn accepts_only_uppercase_three_letter_currency_codes() {
        assert!(CurrencyCode::parse("USD").is_ok());
        assert!(CurrencyCode::parse("usd").is_err());
        assert!(CurrencyCode::parse("US").is_err());
        assert!(CurrencyCode::parse("US1").is_err());
    }

    #[test]
    fn parses_plain_decimal_amounts_using_the_currency_precision_table() {
        let usd = CurrencyCode::parse("USD").expect("USD is valid");
        let jpy = CurrencyCode::parse("JPY").expect("JPY is valid");
        let kwd = CurrencyCode::parse("KWD").expect("KWD is valid");

        assert_eq!(Money::parse_decimal("12.34", usd).unwrap().minor_units(), 1_234);
        assert_eq!(
            Money::parse_decimal("-12.3", CurrencyCode::parse("CAD").unwrap())
                .unwrap()
                .minor_units(),
            -1_230
        );
        assert_eq!(Money::parse_decimal("250", jpy).unwrap().minor_units(), 250);
        assert_eq!(Money::parse_decimal("1.234", kwd).unwrap().minor_units(), 1_234);
    }

    #[test]
    fn rejects_imprecise_malformed_and_unsupported_decimal_amounts() {
        let usd = CurrencyCode::parse("USD").expect("USD is valid");

        assert!(Money::parse_decimal("1.234", usd.clone()).is_err());
        assert!(Money::parse_decimal("1.", usd.clone()).is_err());
        assert!(Money::parse_decimal("1,000.00", usd.clone()).is_err());
        assert!(Money::parse_decimal("1e2", usd.clone()).is_err());
        assert!(Money::parse_decimal("1.00", CurrencyCode::parse("JPY").unwrap()).is_err());
        assert!(Money::parse_decimal("1.00", CurrencyCode::parse("SEK").unwrap()).is_err());
    }
}
