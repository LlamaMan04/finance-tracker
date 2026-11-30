//! Application-facing contracts that coordinate domain rules and infrastructure ports.

pub mod contracts;
pub mod error;
pub mod money_response;
pub mod use_cases;

pub use error::{ApplicationError, ErrorCode};
pub use money_response::MoneyResponseMapper;
