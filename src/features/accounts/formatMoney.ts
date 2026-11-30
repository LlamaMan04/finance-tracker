/** Formats an exact minor-unit string for display without converting it to a JavaScript number. */
export function formatMinorCurrency(minorUnits: string, currency: string): string {
  /** Preserves the backend-authored sign before formatting absolute digits. */
  const isNegative = minorUnits.startsWith("-");
  /** Keeps arbitrary-length minor-unit values exact during display formatting. */
  const absoluteMinorUnits = (isNegative ? minorUnits.slice(1) : minorUnits) || "0";
  /** Uses the browser currency metadata only for presentation precision and symbol placement. */
  const currencyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency });
  const fractionDigits = currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2;
  /** Splits the exact minor-unit amount into integral and fractional display portions. */
  const paddedMinorUnits = absoluteMinorUnits.padStart(fractionDigits + 1, "0");
  const majorUnits =
    fractionDigits === 0 ? paddedMinorUnits : paddedMinorUnits.slice(0, -fractionDigits);
  const fractionalUnits = fractionDigits === 0 ? "" : paddedMinorUnits.slice(-fractionDigits);
  const integerFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const groupedMajorUnits = integerFormatter.format(BigInt(majorUnits));
  const decimalSeparator =
    new Intl.NumberFormat(undefined).formatToParts(1.1).find((part) => part.type === "decimal")
      ?.value ?? ".";
  const formattedNumber =
    fractionDigits === 0
      ? groupedMajorUnits
      : `${groupedMajorUnits}${decimalSeparator}${fractionalUnits}`;
  const currencyParts = currencyFormatter.formatToParts(0);
  const currencySymbol = currencyParts.find((part) => part.type === "currency")?.value ?? currency;
  const currencyIsPrefix =
    (currencyParts.findIndex((part) => part.type === "currency") ?? 0) <
    currencyParts.findIndex((part) => part.type === "integer");
  const signedNumber = `${isNegative ? "−" : ""}${formattedNumber}`;
  return currencyIsPrefix
    ? `${currencySymbol}${signedNumber}`
    : `${signedNumber} ${currencySymbol}`;
}

/** Converts a regular decimal amount such as 12.34 into the exact backend minor-unit string. */
export function moneyAmountToMinorUnits(amount: string, currency: string): string {
  /** Rejects ambiguous grouping, exponent, and floating-point notation at the UI boundary. */
  const match = amount.trim().match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) throw new Error("Enter a valid money amount.");
  /** Uses currency precision for conversion while leaving financial validation to Rust. */
  const fractionDigits =
    new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  const fraction = match[3] ?? "";
  if (fraction.length > fractionDigits)
    throw new Error("Too many decimal places for this currency.");
  const units = `${match[2]}${fraction.padEnd(fractionDigits, "0")}`.replace(/^0+(?=\d)/, "");
  return `${match[1]}${units || "0"}`;
}

/** Formats a backend minor-unit string as a plain regular decimal form for money inputs. */
export function formatMinorAmount(minorUnits: string, currency: string): string {
  const isNegative = minorUnits.startsWith("-");
  const fractionDigits =
    new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  const padded = (isNegative ? minorUnits.slice(1) : minorUnits).padStart(fractionDigits + 1, "0");
  const major = fractionDigits === 0 ? padded : padded.slice(0, -fractionDigits);
  const fraction = fractionDigits === 0 ? "" : `.${padded.slice(-fractionDigits)}`;
  return `${isNegative ? "-" : ""}${major}${fraction}`;
}

/** Maps a signed exact minor-unit amount to a semantic presentation class. */
export function balanceTone(minorUnits: string): "positive" | "negative" | "neutral" {
  const value = BigInt(minorUnits);
  return value > 0n ? "positive" : value < 0n ? "negative" : "neutral";
}

/** Converts stored account identifiers into readable Title Case labels. */
export function formatAccountType(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
