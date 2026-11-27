import rateData from '@/data/exchange-rates.json'

/** Currencies a visitor can choose. AED is the default (largest GCC market). */
export const DISPLAY_CURRENCIES = ['AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'USD'] as const
export type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number]
export const DEFAULT_CURRENCY: DisplayCurrency = 'AED'

export const CURRENCY_NAMES: Record<DisplayCurrency, { en: string; ar: string; arSymbol: string }> = {
  AED: { en: 'UAE dirham', ar: 'درهم إماراتي', arSymbol: 'د.إ' },
  SAR: { en: 'Saudi riyal', ar: 'ريال سعودي', arSymbol: 'ر.س' },
  QAR: { en: 'Qatari riyal', ar: 'ريال قطري', arSymbol: 'ر.ق' },
  KWD: { en: 'Kuwaiti dinar', ar: 'دينار كويتي', arSymbol: 'د.ك' },
  BHD: { en: 'Bahraini dinar', ar: 'دينار بحريني', arSymbol: 'د.ب' },
  OMR: { en: 'Omani rial', ar: 'ريال عُماني', arSymbol: 'ر.ع' },
  USD: { en: 'US dollar', ar: 'دولار أمريكي', arSymbol: '$' },
}

export interface Rates {
  base: string
  date: string
  rates: Record<string, number>
}
export const RATES: Rates = rateData

export const isDisplayCurrency = (c: unknown): c is DisplayCurrency =>
  typeof c === 'string' && (DISPLAY_CURRENCIES as readonly string[]).includes(c)

/** Converts an amount between two currencies using USD-based rates. */
export function convert(amount: number, from: string, to: string, rates: Rates = RATES): number {
  if (from === to) return amount
  const f = rates.rates[from]
  const t = rates.rates[to]
  if (!f || !t) throw new Error(`No exchange rate for ${from} → ${to}`)
  return (amount / f) * t
}

/** Display rounding: whole units for larger amounts, 2 decimals for small ones. */
export function roundForDisplay(amount: number): number {
  return amount >= 100 ? Math.round(amount) : Math.round(amount * 100) / 100
}

export function formatMoneyValue(amount: number): string {
  const v = roundForDisplay(amount)
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(v)
}
