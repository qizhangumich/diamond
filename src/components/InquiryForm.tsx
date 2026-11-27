'use client'
import { useState, type FormEvent } from 'react'
import { getDictionary } from '@/i18n'
import type { Locale } from '@/lib/types'
import { site } from '@/config/site'
import { inquiryToText, submitInquiry, type InquiryPayload, type InquiryType } from '@/lib/inquiry'
import { waLink } from '@/lib/whatsapp'
import { CheckIcon, WhatsAppIcon } from './Icons'

const SHAPES = ['round', 'oval', 'pear', 'emerald', 'cushion', 'radiant', 'princess', 'marquise', 'heart', 'asscher']
const COLORS = ['D', 'E', 'F', 'G', 'H']
const CLARITIES = ['FL/IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1']
const CURRENCIES = ['AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'USD']

type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'stored' } | { kind: 'fallback'; text: string } | { kind: 'error'; text: string }

export function InquiryForm({
  locale,
  type,
  productRef,
  intro,
  large = false,
}: {
  locale: Locale
  type: InquiryType
  productRef?: string
  intro?: string
  large?: boolean
}) {
  const t = getDictionary(locale)
  const f = t.form
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [caratChoice, setCaratChoice] = useState('5')

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const v = (k: string) => String(fd.get(k) ?? '').trim()
    if (v('company')) return // honeypot

    const errs: Record<string, string> = {}
    if (!v('name')) errs.name = f.required
    const phone = v('whatsapp').replace(/[\s()-]/g, '')
    if (!/^\+?\d{7,15}$/.test(phone)) errs.whatsapp = f.invalidPhone
    if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errs.email = f.invalidEmail
    if (!fd.get('consent')) errs.consent = f.required
    setErrors(errs)
    if (Object.keys(errs).length) return

    const details: Record<string, string> = {}
    if (large) {
      details.carat = caratChoice === 'custom' ? `${v('carat_custom')} ct` : `${caratChoice} ct`
      details.shape = v('shape') ? t.shapes[v('shape')] ?? v('shape') : f.noPreference
      details.color = v('color') || f.noPreference
      details.clarity = v('clarity') || f.noPreference
      details.certification = v('certification') ? f.certOptions[v('certification')] : f.noPreference
      if (v('budget')) details.budget = `${v('budget')} ${v('currency')}`
    }
    const payload: InquiryPayload = {
      type,
      locale,
      productRef,
      name: v('name').slice(0, 120),
      whatsapp: phone,
      email: v('email').slice(0, 200),
      country: v('country'),
      message: v('message').slice(0, 2000),
      details,
    }
    setState({ kind: 'sending' })
    const res = await submitInquiry(payload)
    const labels: Record<string, string> = {
      name: f.name, country: f.country, email: f.email, reference: f.reference,
      carat: f.carat, shape: f.shape, color: f.color, clarity: f.clarity, certification: f.certification, budget: f.budget,
    }
    const opener = intro ?? (large ? t.wa.large : t.wa.general)
    const waText = [opener, inquiryToText({ ...payload, country: payload.country ? t.countries[payload.country] : '' }, labels)].join('\n\n')
    if (res.status === 'stored') setState({ kind: 'stored' })
    else if (res.status === 'no_backend') setState({ kind: 'fallback', text: waText })
    else setState({ kind: 'error', text: waText })
  }

  if (state.kind === 'stored') {
    return (
      <div className="border border-line bg-white p-8 text-center" role="status">
        <CheckIcon className="mx-auto h-8 w-8 text-champagne-dark" />
        <p className="mt-4 font-serif text-2xl">{f.successTitle}</p>
        <p className="mt-2 text-stone">{f.successBody}</p>
      </div>
    )
  }
  if (state.kind === 'fallback' || state.kind === 'error') {
    return (
      <div className="border border-line bg-white p-8 text-center" role="status">
        <p className="font-serif text-2xl">{state.kind === 'error' ? f.error : f.fallbackTitle}</p>
        {state.kind === 'fallback' && <p className="mt-2 text-stone">{f.fallbackBody}</p>}
        <a href={waLink(state.text)} target="_blank" rel="noopener" className="btn btn-wa mt-6">
          <WhatsAppIcon /> {f.fallbackCta}
        </a>
      </div>
    )
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-red-700">{errors[k]}</p>

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 border border-line bg-white p-5 sm:grid-cols-2 sm:p-8">
      {large && (
        <>
          <div>
            <label className="label" htmlFor="f-carat">{f.carat}</label>
            <select id="f-carat" name="carat" className="field" value={caratChoice} onChange={(e) => setCaratChoice(e.target.value)}>
              {Object.entries(f.caratOptions).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
          <div>
            {caratChoice === 'custom' ? (
              <>
                <label className="label" htmlFor="f-carat-custom">{f.caratCustom}</label>
                <input id="f-carat-custom" name="carat_custom" type="number" step="0.01" min="0.3" max="30" inputMode="decimal" className="field" dir="ltr" />
              </>
            ) : (
              <>
                <label className="label" htmlFor="f-shape">{f.shape}</label>
                <ShapeSelect id="f-shape" t={t} />
              </>
            )}
          </div>
          {caratChoice === 'custom' && (
            <div>
              <label className="label" htmlFor="f-shape2">{f.shape}</label>
              <ShapeSelect id="f-shape2" t={t} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="f-color">{f.color}</label>
            <select id="f-color" name="color" className="field" defaultValue="">
              <option value="">{f.noPreference}</option>
              {COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-clarity">{f.clarity}</label>
            <select id="f-clarity" name="clarity" className="field" defaultValue="">
              <option value="">{f.noPreference}</option>
              {CLARITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-cert">{f.certification}</label>
            <select id="f-cert" name="certification" className="field" defaultValue="">
              <option value="">{f.noPreference}</option>
              {['IGI', 'GIA', 'NGTC'].map((c) => <option key={c} value={c}>{f.certOptions[c]}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-[1fr_6.5rem] gap-2">
            <div>
              <label className="label" htmlFor="f-budget">{f.budget}</label>
              <input id="f-budget" name="budget" inputMode="numeric" placeholder={f.budgetPlaceholder} className="field" dir="ltr" />
            </div>
            <div>
              <label className="label" htmlFor="f-currency">{f.currency}</label>
              <select id="f-currency" name="currency" className="field" defaultValue="AED">
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="hairline sm:col-span-2" />
        </>
      )}

      <div>
        <label className="label" htmlFor="f-name">{f.name}</label>
        <input id="f-name" name="name" autoComplete="name" className="field" aria-invalid={!!errors.name} />
        {err('name')}
      </div>
      <div>
        <label className="label" htmlFor="f-wa">{f.whatsapp}</label>
        <input id="f-wa" name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" placeholder="+971" className="field" dir="ltr" aria-invalid={!!errors.whatsapp} aria-describedby="f-wa-hint" />
        <p id="f-wa-hint" className="mt-1 text-xs text-stone">{f.whatsappHint}</p>
        {err('whatsapp')}
      </div>
      <div>
        <label className="label" htmlFor="f-email">{f.email}</label>
        <input id="f-email" name="email" type="email" autoComplete="email" className="field" dir="ltr" aria-invalid={!!errors.email} />
        {err('email')}
      </div>
      <div>
        <label className="label" htmlFor="f-country">{f.country}</label>
        <select id="f-country" name="country" className="field" defaultValue="AE">
          {[...site.countries, 'other'].map((c) => <option key={c} value={c}>{t.countries[c]}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="f-msg">{f.message}</label>
        <textarea id="f-msg" name="message" rows={3} maxLength={2000} placeholder={f.messagePlaceholder} className="field" />
      </div>
      {/* Honeypot — hidden from people, filled by bots */}
      <div className="hidden" aria-hidden="true">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm text-graphite">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[#8f7240]" />
          <span>{f.consent}</span>
        </label>
        {err('consent')}
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-dark w-full sm:w-auto" disabled={state.kind === 'sending'}>
          {state.kind === 'sending' ? f.sending : f.submit}
        </button>
      </div>
    </form>
  )
}

function ShapeSelect({ id, t }: { id: string; t: ReturnType<typeof getDictionary> }) {
  return (
    <select id={id} name="shape" className="field" defaultValue="">
      <option value="">{t.form.noPreference}</option>
      {SHAPES.map((s) => <option key={s} value={s}>{t.shapes[s]}</option>)}
    </select>
  )
}
