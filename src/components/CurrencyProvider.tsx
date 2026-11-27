'use client'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  CURRENCY_NAMES, DEFAULT_CURRENCY, DISPLAY_CURRENCIES, convert, formatMoneyValue, isDisplayCurrency,
  type DisplayCurrency,
} from '@/lib/currency'
import type { Locale } from '@/lib/types'

const KEY = 'gld-currency'
const Ctx = createContext<{ currency: DisplayCurrency; setCurrency: (c: DisplayCurrency) => void }>({
  currency: DEFAULT_CURRENCY,
  setCurrency: () => {},
})

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, set] = useState<DisplayCurrency>(DEFAULT_CURRENCY)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (isDisplayCurrency(saved)) set(saved)
    } catch {}
  }, [])
  const setCurrency = useCallback((c: DisplayCurrency) => {
    set(c)
    try { localStorage.setItem(KEY, c) } catch {}
  }, [])
  return <Ctx.Provider value={{ currency, setCurrency }}>{children}</Ctx.Provider>
}

/** Returns the visitor's currency and a formatter that converts from the price's own currency. */
export function useCurrency() {
  const { currency, setCurrency } = useContext(Ctx)
  const money = useCallback(
    (amount: number, from: string) => formatMoneyValue(convert(amount, from, currency)),
    [currency],
  )
  return { currency, setCurrency, money }
}

/** `className` replaces the default display class, e.g. "hidden sm:inline-flex". */
export function CurrencySelect({ locale, className = 'inline-flex' }: { locale: Locale; className?: string }) {
  const { currency, setCurrency } = useCurrency()
  return (
    <label className={`relative items-center ${className}`} dir="ltr">
      <span className="sr-only">{locale === 'ar' ? 'العملة' : 'Currency'}</span>
      <select
        value={currency}
        onChange={(e) => isDisplayCurrency(e.target.value) && setCurrency(e.target.value)}
        className="cursor-pointer appearance-none border border-line bg-transparent py-1.5 text-sm text-graphite hover:border-champagne-dark focus:border-champagne-dark focus:outline-none pe-6 ps-2.5"
      >
        {DISPLAY_CURRENCIES.map((c) => (
          <option key={c} value={c} title={CURRENCY_NAMES[c][locale]}>
            {c}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 10 6" className="pointer-events-none absolute h-1.5 w-2.5 text-stone end-2" aria-hidden="true">
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </label>
  )
}
