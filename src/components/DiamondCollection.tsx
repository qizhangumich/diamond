'use client'
import { useMemo, useState } from 'react'
import { getDictionary } from '@/i18n'
import type { Diamond, Locale } from '@/lib/types'
import { fetchLiveDiamonds, useLive } from '@/lib/live-data'
import { DiamondCard } from './DiamondCard'

const COLOR_ORDER = 'DEFGHIJKLMNOPQRSTUVWXYZ'
const CLARITY_ORDER = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3']
const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))]

export function DiamondCollection({ locale, initial }: { locale: Locale; initial: Diamond[] }) {
  const t = getDictionary(locale)
  const c = t.collection
  const [all, live] = useLive(initial, fetchLiveDiamonds)
  const prebuilt = useMemo(() => new Set(initial.map((d) => d.slug)), [initial])

  const caratMin = Math.floor(Math.min(...all.map((d) => d.carat)) * 10) / 10
  const caratMax = Math.ceil(Math.max(...all.map((d) => d.carat)) * 10) / 10
  const [minC, setMinC] = useState<number | ''>('')
  const [maxC, setMaxC] = useState<number | ''>('')
  const [shapes, setShapes] = useState<string[]>([])
  const [colors, setColors] = useState<string[]>([])
  const [clarities, setClarities] = useState<string[]>([])
  const [labs, setLabs] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [sort, setSort] = useState<'carat_desc' | 'carat_asc' | 'color'>('carat_desc')

  const opts = useMemo(
    () => ({
      shapes: uniq(all.map((d) => d.shape)),
      colors: uniq(all.map((d) => d.color)).sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)),
      clarities: uniq(all.map((d) => d.clarity)).sort((a, b) => CLARITY_ORDER.indexOf(a) - CLARITY_ORDER.indexOf(b)),
      labs: uniq(all.map((d) => d.lab)).sort(),
    }),
    [all],
  )

  const list = useMemo(() => {
    const r = all.filter(
      (d) =>
        d.availability !== 'sold' &&
        (minC === '' || d.carat >= minC) &&
        (maxC === '' || d.carat <= maxC) &&
        (!shapes.length || shapes.includes(d.shape)) &&
        (!colors.length || (d.color && colors.includes(d.color))) &&
        (!clarities.length || (d.clarity && clarities.includes(d.clarity))) &&
        (!labs.length || labs.includes(d.lab)),
    )
    return r.sort((a, b) =>
      sort === 'carat_asc'
        ? a.carat - b.carat
        : sort === 'carat_desc'
          ? b.carat - a.carat
          : COLOR_ORDER.indexOf(a.color ?? 'Z') - COLOR_ORDER.indexOf(b.color ?? 'Z') || b.carat - a.carat,
    )
  }, [all, minC, maxC, shapes, colors, clarities, labs, sort])

  const toggle = (setter: (f: (v: string[]) => string[]) => void, v: string) =>
    setter((xs) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]))
  const reset = () => {
    setMinC(''); setMaxC(''); setShapes([]); setColors([]); setClarities([]); setLabs([])
  }
  const active = minC !== '' || maxC !== '' || shapes.length + colors.length + clarities.length + labs.length > 0
  const caratSteps = Array.from({ length: Math.round((caratMax - caratMin) * 10) + 1 }, (_, i) => +(caratMin + i / 10).toFixed(1))

  const Chips = ({ label, values, selected, onToggle, render }: { label: string; values: string[]; selected: string[]; onToggle: (v: string) => void; render?: (v: string) => string }) => (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button key={v} type="button" className="chip" aria-pressed={selected.includes(v)} onClick={() => onToggle(v)}>
            {render ? render(v) : v}
          </button>
        ))}
      </div>
    </fieldset>
  )

  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_1fr]">
      <aside aria-label={c.filters}>
        <div className="border border-line bg-white lg:border-0 lg:bg-transparent">
          <button
            type="button"
            className="flex w-full items-center justify-between p-4 lg:hidden"
            aria-expanded={showFilters}
            aria-controls="diamond-filters"
            onClick={() => setShowFilters((v) => !v)}
          >
            <span className="eyebrow">{c.filters}{active ? ' •' : ''}</span>
            <span className={`text-stone transition-transform ${showFilters ? 'rotate-180' : ''}`} aria-hidden="true">⌄</span>
          </button>
          <div id="diamond-filters" className={`${showFilters ? 'block' : 'hidden'} space-y-6 p-4 pt-0 lg:block lg:p-0`}>
            <fieldset>
              <legend className="label">{c.carat}</legend>
              <div className="grid grid-cols-2 gap-2">
                <select aria-label={`${c.carat} ${c.min}`} className="field" value={minC} onChange={(e) => setMinC(e.target.value === '' ? '' : Number(e.target.value))}>
                  <option value="">{c.min}</option>
                  {caratSteps.map((s) => <option key={s} value={s}>{s.toFixed(1)} ct</option>)}
                </select>
                <select aria-label={`${c.carat} ${c.max}`} className="field" value={maxC} onChange={(e) => setMaxC(e.target.value === '' ? '' : Number(e.target.value))}>
                  <option value="">{c.max}</option>
                  {caratSteps.map((s) => <option key={s} value={s}>{s.toFixed(1)} ct</option>)}
                </select>
              </div>
            </fieldset>
            <Chips label={c.shape} values={opts.shapes} selected={shapes} onToggle={(v) => toggle(setShapes, v)} render={(v) => t.shapes[v] ?? v} />
            <Chips label={c.color} values={opts.colors} selected={colors} onToggle={(v) => toggle(setColors, v)} />
            <Chips label={c.clarity} values={opts.clarities} selected={clarities} onToggle={(v) => toggle(setClarities, v)} />
            <Chips label={c.certification} values={opts.labs} selected={labs} onToggle={(v) => toggle(setLabs, v)} />
            {active && (
              <button type="button" onClick={reset} className="text-sm text-champagne-dark underline underline-offset-4">
                {t.common.reset}
              </button>
            )}
          </div>
        </div>
      </aside>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <p className="text-sm text-stone" aria-live="polite">
            {t.common.results(list.length)}
            {live && <span className="ms-3 text-xs text-champagne-dark">● {t.common.liveData}</span>}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-stone">{c.sort}</span>
            <select className="field !min-h-10 !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="carat_desc">{c.sortCaratDesc}</option>
              <option value="carat_asc">{c.sortCaratAsc}</option>
              <option value="color">{c.sortColor}</option>
            </select>
          </label>
        </div>
        {list.length === 0 ? (
          <p className="py-16 text-center text-stone">{c.empty}</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <DiamondCard key={d.certificateNumber} d={d} locale={locale} prebuilt={prebuilt.has(d.slug)} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
