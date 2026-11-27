'use client'
import { getSupabase } from './supabase'
import type { Locale } from './types'

export type InquiryType = 'product' | 'large_stone' | 'general' | 'price_list'

export interface InquiryPayload {
  type: InquiryType
  locale: Locale
  productRef?: string
  name: string
  whatsapp: string
  email?: string
  country?: string
  message?: string
  /** Non-personal specification fields (carat, shape, budget…). */
  details?: Record<string, string>
}

export type SubmitResult = { status: 'stored' } | { status: 'no_backend' } | { status: 'error'; message: string }

/**
 * Stores the inquiry through the `submit_inquiry` database function, which validates
 * the input and encrypts personal fields. Visitors cannot read any inquiry back.
 */
export async function submitInquiry(p: InquiryPayload): Promise<SubmitResult> {
  const sb = getSupabase()
  if (!sb) return { status: 'no_backend' }
  const { error } = await sb.rpc('submit_inquiry', {
    p_type: p.type,
    p_locale: p.locale,
    p_product_ref: p.productRef ?? null,
    p_name: p.name,
    p_whatsapp: p.whatsapp,
    p_email: p.email || null,
    p_country: p.country || null,
    p_message: p.message || null,
    p_details: p.details ?? {},
  })
  if (error) return { status: 'error', message: error.message }
  return { status: 'stored' }
}

export function inquiryToText(p: InquiryPayload, labels: Record<string, string>): string {
  const lines = [
    p.message,
    ...Object.entries(p.details ?? {}).filter(([, v]) => v).map(([k, v]) => `${labels[k] ?? k}: ${v}`),
    p.productRef ? `${labels.reference ?? 'Ref'}: ${p.productRef}` : '',
    `${labels.name ?? 'Name'}: ${p.name}`,
    p.country ? `${labels.country ?? 'Country'}: ${p.country}` : '',
    p.email ? `${labels.email ?? 'Email'}: ${p.email}` : '',
  ]
  return lines.filter(Boolean).join('\n')
}
