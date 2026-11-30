# Money API Contract

This document defines the planned Tauri response contract for money. It is a contract-only change; the current response fields remain in place until the migration is implemented atomically.

## Response values

Every money-bearing response will expose both fields below with its existing ISO-style `currency` code:

```ts
{
  amount: "-12.34",
  formattedAmount: "-$12.34",
  currency: "USD"
}
```

- `amount` is a canonical, exact, ASCII plain-decimal string. It has no grouping separators or currency symbol and is appropriate for pre-filling money inputs.
- `formattedAmount` is a deterministic Rust-produced display string that includes the currency symbol. It is for rendering only and must not be parsed by the frontend.
- Rust determines both the decimal precision and currency symbol from its supported-currency table. JavaScript must not calculate, convert, or localize money values received from Rust.

## Internal representation

Rust and SQLite continue to use signed integer minor units for storage, validation, arithmetic, and aggregates. Minor-unit values are implementation details and will be removed from the TypeScript response boundary during the implementation migration.

## Display convention

The initial display convention is non-localized and places the sign before the symbol, such as `-$12.34`, `CA$12.34`, and `¥250`. Locale-aware presentation is intentionally out of scope for this migration.
