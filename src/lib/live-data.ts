'use client'
/**
 * Live data from the Supabase PUBLIC views (selling prices only).
 * The static site ships with build-time data; when a backend is configured the
 * browser refreshes it, so admin imports show up without rebuilding the site.
 */
import { useEffect, useState } from 'react'
import { getSupabase } from './supabase'
import type { Diamond, PriceItem } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function mapDiamondRow(r: any): Diamond {
  return {
    slug: r.slug,
    sourceIndex: r.source_index,
    certificateNumber: r.certificate_number,
    productionMethod: r.production_method ?? '',
    certificateType: r.certificate_type ?? '',
    lab: r.lab ?? '',
    labBranch: r.lab_branch,
    carat: Number(r.carat),
    measurements: r.measurements,
    shape: r.shape ?? '',
    color: r.color,
    clarity: r.clarity,
    cut: r.cut,
    proportions: r.proportions,
    finish: r.finish,
    polish: r.polish,
    symmetry: r.symmetry,
    availability: r.availability ?? 'on_request',
    price:
      r.selling_price != null && r.price_currency && r.price_unit
        ? { amount: Number(r.selling_price), currency: r.price_currency, unit: r.price_unit }
        : null,
    imageUrl: r.image_url,
  }
}

export function mapPriceRow(r: any): PriceItem {
  return {
    key: r.item_key,
    section: r.section,
    method: r.method ?? '',
    shape: r.shape ?? '',
    sizeType: r.size_type,
    size: r.size_mm ?? '',
    weightLabel: r.weight_label ?? '',
    weightMin: r.weight_min_ct == null ? null : Number(r.weight_min_ct),
    weightMax: r.weight_max_ct == null ? null : Number(r.weight_max_ct),
    grade: r.grade ?? '',
    unit: r.unit,
    currency: r.currency,
    price: Number(r.selling_price),
    sortOrder: r.sort_order ?? 0,
  }
}

export async function fetchLiveDiamonds(): Promise<Diamond[] | null> {
  const sb = getSupabase()
  if (!sb) return null
  const { data, error } = await sb.from('public_diamonds').select('*').order('sort_order')
  if (error || !data) return null
  return data.map(mapDiamondRow)
}

export async function fetchLivePriceList(): Promise<{ items: PriceItem[]; updated: string | null } | null> {
  const sb = getSupabase()
  if (!sb) return null
  const { data, error } = await sb.from('public_price_list').select('*').order('sort_order')
  if (error || !data || data.length === 0) return null
  const updated = data.reduce<string | null>((m, r: any) => (!m || r.updated_at > m ? r.updated_at : m), null)
  return { items: data.map(mapPriceRow), updated: updated ? updated.slice(0, 10) : null }
}

export function useLive<T>(initial: T, fetcher: () => Promise<T | null>): [T, boolean] {
  const [value, setValue] = useState<T>(initial)
  const [live, setLive] = useState(false)
  useEffect(() => {
    let cancelled = false
    fetcher().then((v) => {
      if (!cancelled && v) {
        setValue(v)
        setLive(true)
      }
    }).catch(() => {})
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return [value, live]
}
