use crate::application::ApplicationError;
use crate::application::contracts::MoneyDto;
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

    /// Returns the deterministic display symbol for one supported currency.
    pub fn symbol(&self) -> Result<&'static str, ApplicationError> {
        let symbol = match self.as_str() {
            "USD" => "$",
            "CAD" => "CA$",
            "AUD" => "A$",
            "NZD" => "NZ$",
            "EUR" => "€",
            "GBP" => "£",
            "CHF" => "CHF ",
            "CNY" => "CN¥",
            "INR" => "₹",
            "BRL" => "R$",
            "MXN" => "MX$",
            "JPY" => "¥",
            "KRW" => "₩",
            "BHD" => "BHD ",
            "KWD" => "KWD ",
            "OMR" => "OMR ",
            _ => return Err(ApplicationError::validation()),
        };

        Ok(symbol)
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

    /// Converts the exact stored value to a canonical plain-decimal API string.
    pub fn decimal_amount(&self) -> Result<String, ApplicationError> {
        Ok(decimal_amount(self.minor_units, self.currency.fraction_digits()?))
    }

    /// Converts the exact stored value to a deterministic symbol-inclusive display string.
    pub fn formatted_amount(&self) -> Result<String, ApplicationError> {
        let decimal = self.decimal_amount()?;
        let sign = if self.minor_units < 0 { "-" } else { "" };

        Ok(format!("{sign}{}{}", self.currency.symbol()?, decimal.trim_start_matches('-')))
    }

    /// Builds the paired value reserved for Rust-to-TypeScript money responses.
    pub fn to_dto(&self) -> Result<MoneyDto, ApplicationError> {
        Ok(MoneyDto { amount: self.decimal_amount()?, formatted_amount: self.formatted_amount()? })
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

/// Converts signed minor units to a non-localized decimal string without floating-point arithmetic.
fn decimal_amount(minor_units: i64, fraction_digits: u32) -> String {
    let is_negative = minor_units < 0;
    let absolute = i128::from(minor_units).abs();
    let divisor = 10_i128.pow(fraction_digits);
    let whole = absolute / divisor;

    if fraction_digits == 0 {
        return format!("{}{}", if is_negative { "-" } else { "" }, whole);
    }

    let fraction = absolute % divisor;
    format!(
        "{}{}.{fraction:0width$}",
        if is_negative { "-" } else { "" },
        whole,
        width = fraction_digits as usize
    )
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

    #[test]
    fn serializes_plain_and_symbol_inclusive_amounts_without_floating_point() {
        let cad = Money::new(-1_230, CurrencyCode::parse("CAD").unwrap());
        let jpy = Money::new(250, CurrencyCode::parse("JPY").unwrap());
        let kwd = Money::new(1_234, CurrencyCode::parse("KWD").unwrap());

        assert_eq!(cad.decimal_amount().unwrap(), "-12.30");
        assert_eq!(cad.formatted_amount().unwrap(), "-CA$12.30");
        assert_eq!(jpy.formatted_amount().unwrap(), "¥250");
        assert_eq!(kwd.formatted_amount().unwrap(), "KWD 1.234");
    }

    #[test]
    fn builds_the_shared_money_response_dto() {
        let amount = Money::new(1_234, CurrencyCode::parse("USD").unwrap())
            .to_dto()
            .expect("USD is supported");

        assert_eq!(amount.amount, "12.34");
        assert_eq!(amount.formatted_amount, "$12.34");
    }
}
