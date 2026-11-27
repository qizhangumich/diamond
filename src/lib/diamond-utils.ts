import type { Diamond } from './types'

export function diamondSlug(d: Pick<Diamond, 'carat' | 'shape' | 'productionMethod' | 'color' | 'clarity' | 'lab' | 'certificateNumber'>): string {
  const parts = [
    d.carat.toFixed(2).replace('.', '-'),
    'carat',
    d.shape || 'diamond',
    d.productionMethod || '',
    'lab-grown-diamond',
    d.color ?? '',
    d.clarity ?? '',
    d.lab ?? '',
    d.certificateNumber,
  ]
  return parts
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/** "6.79-6.82*4.1" → "6.79-6.82 × 4.1 mm" (display only; data stays as in source). */
export function formatMeasurements(m: string | null): string | null {
  if (!m) return null
  return `${m.replace(/\s*\*\s*/g, ' × ')} mm`
}

export function formatCarat(c: number): string {
  return c.toFixed(2)
}

const BRANCHES: Record<string, { en: string; ar: string }> = {
  广州: { en: 'Guangzhou', ar: 'قوانغتشو' },
  北京: { en: 'Beijing', ar: 'بكين' },
  上海: { en: 'Shanghai', ar: 'شنغهاي' },
  深圳: { en: 'Shenzhen', ar: 'شنتشن' },
}

/** "NGTC (广州)" → "NGTC (Guangzhou)"; unknown branch codes (e.g. "SH") are kept as in the source. */
export function labDisplay(d: Pick<Diamond, 'lab' | 'labBranch' | 'certificateType'>, locale: 'en' | 'ar'): string {
  if (!d.lab) return d.certificateType
  if (!d.labBranch) return d.lab
  const b = BRANCHES[d.labBranch]?.[locale] ?? d.labBranch
  return `${d.lab} (${b})`
}
