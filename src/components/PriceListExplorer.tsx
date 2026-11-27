'use client'
import { useMemo, useState } from 'react'
import { getDictionary } from '@/i18n'
import type { Locale, PriceItem, PriceListData } from '@/lib/types'
import { fetchLivePriceList, useLive } from '@/lib/live-data'
import { RATES } from '@/lib/currency'
import { waLink } from '@/lib/whatsapp'
import { CurrencySelect, useCurrency } from './CurrencyProvider'
import { ShapeIcon } from './DiamondArt'
import { SearchIcon, WhatsAppIcon } from './Icons'

const BANDS: Record<string, [number, number]> = {
  lt001: [0, 0.01],
  b001: [0.01, 0.05],
  b005: [0.05, 0.2],
  b020: [0.2, 0.5],
  b050: [0.5, 1],
  b100: [1, Infinity],
}
const NONE = '__none__'
const squash = (s: string) => s.toLowerCase().replace(/×/g, '*').replace(/\s+/g, '')

interface Group {
  id: string
  section: string
  shape: string
  sizeType: string
  variants: { id: string; method: string; grade: string }[]
  rows: { id: string; size: string; weight: string; cells: Record<string, PriceItem> }[]
}

export function PriceListExplorer({ locale, initial }: { locale: Locale; initial: PriceListData }) {
  const t = getDictionary(locale)
  const p = t.priceList
  const { currency, money } = useCurrency()
  const [live, isLive] = useLive<{ items: PriceItem[]; updated: string | null }>(
    { items: initial.items, updated: initial.sourceUpdated },
    fetchLivePriceList,
  )
  const items = live.items
  const [q, setQ] = useState('')
  const [section, setSection] = useState('')
  const [shape, setShape] = useState('')
  const [method, setMethod] = useState('')
  const [grade, setGrade] = useState('')
  const [band, setBand] = useState('')

  const tableItems = useMemo(() => items.filter((i) => i.section !== 'option'), [items])
  const options = useMemo(() => items.filter((i) => i.section === 'option'), [items])
  const opt = useMemo(() => {
    const u = (f: (i: PriceItem) => string) => [...new Set(tableItems.map(f))]
    return { sections: u((i) => i.section), shapes: u((i) => i.shape), methods: u((i) => i.method), grades: u((i) => i.grade) }
  }, [tableItems])

  const filtered = useMemo(() => {
    const needle = squash(q)
    return tableItems.filter((i) => {
      if (section && i.section !== section) return false
      if (shape && i.shape !== shape) return false
      if (method && (method === NONE ? i.method !== '' : i.method !== method)) return false
      if (grade && (grade === NONE ? i.grade !== '' : i.grade !== grade)) return false
      if (band) {
        if (i.weightMin == null && i.weightMax == null) return false
        const lo = i.weightMin ?? i.weightMax!
        const hi = i.weightMax ?? i.weightMin!
        const mid = (lo + hi) / 2
        const [a, b] = BANDS[band]
        if (!(mid >= a && mid < b)) return false
      }
      if (needle) {
        const hay = squash(
          [i.size, i.weightLabel, i.method, i.grade, t.shapes[i.shape] ?? i.shape, getDictionary('en').shapes[i.shape] ?? '', p.sectionShort[i.section], money(i.price, i.currency).replace(/,/g, '')].join(' '),
        )
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [tableItems, q, section, shape, method, grade, band, t, p, money])

  const groups = useMemo(() => {
    const map = new Map<string, Group>()
    for (const i of [...filtered].sort((a, b) => a.sortOrder - b.sortOrder)) {
      const gid = `${i.section}|${i.shape}`
      let g = map.get(gid)
      if (!g) {
        g = { id: gid, section: i.section, shape: i.shape, sizeType: i.sizeType, variants: [], rows: [] }
        map.set(gid, g)
      }
      const vid = `${i.method}|${i.grade}`
      if (!g.variants.some((v) => v.id === vid)) g.variants.push({ id: vid, method: i.method, grade: i.grade })
      const rid = `${i.size}|${i.weightLabel}`
      let row = g.rows.find((r) => r.id === rid)
      if (!row) {
        row = { id: rid, size: i.size, weight: i.weightLabel, cells: {} }
        g.rows.push(row)
      }
      row.cells[vid] = i
    }
    return [...map.values()]
  }, [filtered])

  const updatedLabel = live.updated
    ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric', ...(live.updated.length > 7 ? { day: 'numeric' } : {}) }).format(
        new Date(live.updated.length === 7 ? `${live.updated}-01T00:00:00` : `${live.updated}T00:00:00`),
      )
    : null
  const active = q || section || shape || method || grade || band
  const reset = () => { setQ(''); setSection(''); setShape(''); setMethod(''); setGrade(''); setBand('') }
  const weightText = (w: string) => w.replace(/ ct\b/g, ` ${t.common.ct}`).replace(/\(set of 4\)/, '')
  const unitSuffix = (i: PriceItem) => (i.unit === 'per_piece' ? p.perPc : p.perCt)
  const rateDate = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${RATES.date}T00:00:00`),
  )

  return (
    <div>
      <div className="grid gap-4 border border-line bg-white p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          {updatedLabel && <p className="eyebrow">{p.updated(updatedLabel)}</p>}
          <p className="mt-2 text-sm leading-relaxed text-graphite">{p.currencyNote(currency, rateDate)}</p>
          {options.map((o) =>
            o.key === 'option-hpht-no-phosphorescence' ? (
              <p key={o.key} className="mt-2 text-sm leading-relaxed text-graphite">{p.optionHpht(`${currency} ${money(o.price, o.currency)}`)}</p>
            ) : null,
          )}
          {isLive && <p className="mt-2 text-xs text-champagne-dark">● {t.common.liveData}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="label !mb-0">{p.currencyLabel}</span>
          <CurrencySelect locale={locale} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="relative lg:col-span-2">
          <span className="label">{p.search}</span>
          <SearchIcon className="pointer-events-none absolute bottom-3.5 h-4 w-4 text-stone start-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={p.searchPlaceholder} className="field ps-9" type="search" dir="auto" />
        </label>
        <Select label={p.group} value={section} onChange={setSection} all={t.common.all}
          options={opt.sections.map((s) => [s, p.sectionShort[s] ?? s])} />
        <Select label={p.shape} value={shape} onChange={setShape} all={t.common.all}
          options={opt.shapes.map((s) => [s, t.shapes[s] ?? s])} />
        <Select label={p.method} value={method} onChange={setMethod} all={t.common.all}
          options={opt.methods.map((m) => [m || NONE, m || p.notStated])} />
        <Select label={p.grade} value={grade} onChange={setGrade} all={t.common.all}
          options={opt.grades.map((g) => [g || NONE, g || p.notStated])} />
        <Select label={p.sizeBand} value={band} onChange={setBand} all={t.common.all}
          options={Object.keys(BANDS).map((b) => [b, p.bands[b]])} />
        <div className="flex items-end gap-4 text-sm text-stone sm:col-span-2 lg:col-span-6">
          <span aria-live="polite">{t.common.rows(filtered.length)}</span>
          {active && (
            <button type="button" onClick={reset} className="text-champagne-dark underline underline-offset-4">{t.common.reset}</button>
          )}
        </div>
      </div>

      {groups.length === 0 && <p className="py-16 text-center text-stone">{p.empty}</p>}

      <div className="mt-8 space-y-12">
        {groups.map((g) => {
          const shapeName = t.shapes[g.shape] ?? g.shape
          const sizeHead = g.sizeType === 'length' ? p.colLength : g.sizeType === 'diameter' ? p.colDiameter : p.colDimensions
          const hasSize = g.rows.some((r) => r.size)
          const hasWeight = g.rows.some((r) => r.weight)
          const single = g.variants.length === 1
          const note =
            g.shape === 'cross_set' ? p.crossNote
              : g.shape.endsWith('baguette') ? p.baguetteNote
                : g.section === 'cvd_fancy' ? p.cvdNote : null
          return (
            <section key={g.id} aria-labelledby={`g-${g.id}`}>
              <div className="flex items-center gap-3">
                <ShapeIcon shape={g.shape} className="h-7 w-7 shrink-0 text-champagne-dark" />
                <div>
                  <h2 id={`g-${g.id}`} className="font-serif text-2xl leading-tight">{shapeName}</h2>
                  <p className="text-xs tracking-[0.12em] text-stone uppercase">{p.sections[g.section]}</p>
                </div>
              </div>
              {note && <p className="mt-2 text-sm text-stone">{note}</p>}
              <p className="mt-3 text-end text-[0.7rem] tracking-[0.1em] text-stone uppercase sm:hidden" dir="ltr">{p.colPrice(currency, p.perCt)}</p>
              <div className="relative mt-1 overflow-x-auto border border-line bg-white sm:mt-4">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-pearl text-start text-[0.7rem] tracking-[0.1em] text-graphite uppercase">
                      {hasSize && <th scope="col" className="px-3 py-3 text-start font-medium">{sizeHead}</th>}
                      {hasWeight && <th scope="col" className={`px-3 py-3 text-start font-medium ${hasSize ? 'hidden sm:table-cell' : ''}`}>{g.section === 'round' ? p.colWeightRound : p.colWeight}</th>}
                      {g.variants.map((v) => (
                        <th key={v.id} scope="col" className="px-2 py-3 text-end font-medium sm:px-3">
                          {single && !v.grade ? p.colPrice(currency, p.perCt) : (
                            <>
                              <span dir="ltr">{p.gradeLabel(v.method, v.grade) || p.colPrice(currency, p.perCt)}</span>
                              {v.method === 'CVD' && g.section === 'round' && <span className="block text-[0.6rem] normal-case tracking-normal text-champagne-dark">{p.defaultCvd}</span>}
                            </>
                          )}
                        </th>
                      ))}
                      <th scope="col" className="w-12 px-2 py-3"><span className="sr-only">{p.inquire}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((r) => {
                      const desc = [
                        `${getDictionary(locale).shapes[g.shape] ?? g.shape}`,
                        r.size && `${r.size} mm`,
                        r.weight,
                        p.sectionShort[g.section],
                      ].filter(Boolean).join(', ')
                      return (
                        <tr key={r.id} className="border-t border-line/80 hover:bg-ivory">
                          {hasSize && (
                            <td className="px-3 py-2.5 whitespace-nowrap tabular-nums" dir="ltr">
                              {r.size || '—'}
                              {hasWeight && r.weight && <span className="block text-[0.7rem] text-stone sm:hidden">{weightText(r.weight)}</span>}
                            </td>
                          )}
                          {hasWeight && <td className={`px-3 py-2.5 whitespace-nowrap text-stone ${hasSize ? 'hidden sm:table-cell' : ''}`} dir="ltr">{r.weight ? weightText(r.weight) : '—'}</td>}
                          {g.variants.map((v) => {
                            const it = r.cells[v.id]
                            return (
                              <td key={v.id} className="px-2 py-2.5 text-end whitespace-nowrap tabular-nums sm:px-3" dir="ltr">
                                {it ? (
                                  <>
                                    <span className="hidden text-[0.7rem] text-stone sm:inline">{currency} </span>
                                    <span className="font-medium">{money(it.price, it.currency)}</span>
                                    <span className={`text-[0.7rem] text-stone ${it.unit === 'per_carat' ? 'hidden sm:inline' : ''}`}> {unitSuffix(it)}</span>
                                  </>
                                ) : (
                                  <span className="text-stone">—</span>
                                )}
                              </td>
                            )
                          })}
                          <td className="px-2 py-1 text-center">
                            <a
                              href={waLink(t.wa.priceRow(desc))}
                              target="_blank"
                              rel="noopener"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1f7a4d] hover:bg-pearl"
                              aria-label={`${p.inquire}: ${desc}`}
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                            </a>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )
        })}
      </div>
      <p className="mt-10 text-sm text-stone">
        {p.unlisted}
      </p>
    </div>
  )
}

function Select({ label, value, onChange, options, all }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; all: string }) {
  return (
    <label>
      <span className="label">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}
