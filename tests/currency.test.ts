import { describe, expect, it } from 'vitest'
import { convert, DISPLAY_CURRENCIES, formatMoneyValue, RATES } from '../src/lib/currency'
import priceList from '../src/data/price-list.json'

const rates = { base: 'USD', date: '2026-01-01', rates: { USD: 1, CNY: 7, AED: 3.6725, KWD: 0.3 } }

describe('currency conversion', () => {
  it('converts through USD', () => {
    expect(convert(700, 'CNY', 'USD', rates)).toBeCloseTo(100)
    expect(convert(700, 'CNY', 'AED', rates)).toBeCloseTo(367.25)
    expect(convert(100, 'USD', 'USD', rates)).toBe(100)
  })
  it('rounds large amounts to whole units and small ones to 2 decimals', () => {
    expect(formatMoneyValue(865.4)).toBe('865')
    expect(formatMoneyValue(1234.6)).toBe('1,235')
    expect(formatMoneyValue(12.345)).toBe('12.35')
  })
  it('has a rate for every display currency and every price-list currency', () => {
    for (const c of [...DISPLAY_CURRENCIES, ...new Set(priceList.items.map((i) => i.currency))]) {
      expect(RATES.rates[c], c).toBeGreaterThan(0)
    }
  })
})
