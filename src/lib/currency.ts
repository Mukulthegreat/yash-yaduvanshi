export type SupportedCurrency = "INR" | "USD";

export function normalizeCurrency(input?: string | null): SupportedCurrency {
  return input?.toUpperCase() === "USD" ? "USD" : "INR";
}

export function getProductPriceMinor(
  product: { priceInr: number; priceUsdCents: number },
  currency: SupportedCurrency
): number {
  return currency === "USD" ? product.priceUsdCents : product.priceInr * 100;
}

export function getProductOriginalPriceMinor(
  product: {
    originalPriceInr?: number | null;
    originalPriceUsdCents?: number | null;
  },
  currency: SupportedCurrency
): number | null {
  if (currency === "USD") {
    return product.originalPriceUsdCents ?? null;
  }
  return product.originalPriceInr ? product.originalPriceInr * 100 : null;
}

export function formatMinorPrice(
  amountMinor: number,
  currency: SupportedCurrency
): string {
  if (currency === "USD") {
    const dollars = amountMinor / 100;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: dollars % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(dollars);
  }
  const rupees = amountMinor / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatProductPrice(
  product: { priceInr: number; priceUsdCents: number },
  currency: SupportedCurrency
): string {
  if (currency === "INR" && product.priceInr === 0) return "Free";
  if (currency === "USD" && product.priceUsdCents === 0) return "Free";
  return formatMinorPrice(getProductPriceMinor(product, currency), currency);
}
