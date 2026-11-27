/**
 * Public selling price calculation.
 *
 * The markup factor is a confidential business setting. It is NOT stored in this
 * public repository: build scripts read it from `private/pricing.config.json` or the
 * PRICE_MARKUP_FACTOR environment variable, and Supabase reads it from the private
 * `pricing_settings` table. The browser bundle never needs it, because only finished
 * selling prices are ever published.
 *
 * The selling price is always computed from the ORIGINAL supplier price, so the markup
 * is applied exactly once no matter how many times data is re-imported.
 */
export function sellingPrice(supplierPrice: number, markupFactor: number): number {
  if (!Number.isFinite(supplierPrice) || supplierPrice < 0) {
    throw new Error(`Invalid supplier price: ${supplierPrice}`)
  }
  if (!Number.isFinite(markupFactor) || markupFactor < 1 || markupFactor > 5) {
    throw new Error(`Invalid markup factor: ${markupFactor}`)
  }
  // Round to 2 decimals using integer cents to avoid floating point drift (e.g. 1310 * f).
  return Math.round(supplierPrice * markupFactor * 100) / 100
}

export function formatAmount(amount: number): string {
  // Western digits on both locales — standard for prices across the GCC.
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
