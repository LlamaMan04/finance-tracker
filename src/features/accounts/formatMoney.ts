/** Maps a canonical Rust-authored decimal amount to a semantic presentation class. */
export function moneyTone(amount: string): "positive" | "negative" | "neutral" {
  if (amount.startsWith("-")) return "negative";
  return /^0(?:\.0+)?$/.test(amount) ? "neutral" : "positive";
}

/** Converts stored account identifiers into readable Title Case labels. */
export function formatAccountType(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
