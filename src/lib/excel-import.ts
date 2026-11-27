/**
 * Shared Excel parsing for inventory and price-list imports.
 * Used by the build script (Node) and by the admin import screen (browser).
 * Header matching accepts the original Chinese supplier headers and English headers.
 */
import type { Availability, PriceSection, PriceUnit, SizeType } from './types'

export type Cell = string | number | boolean | Date | null
export type Row = Cell[]

const norm = (v: Cell) =>
  String(v ?? '')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/\s+/g, '')
    .toLowerCase()

const str = (v: Cell): string | null => {
  if (v === null || v === undefined) return null
  const s = String(v)
    .replace(/（/g, ' (')
    .replace(/）/g, ')')
    .replace(/\s+/g, ' ')
    .trim()
  return s === '' ? null : s
}

const num = (v: Cell): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '').trim())
  return Number.isFinite(n) ? n : null
}

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

const INVENTORY_HEADERS = {
  sourceIndex: ['序号', 'no', 'no.', '#', 'index'],
  certificateNumber: ['证书编号', '证书编码', '证书号', 'certificate', 'certificatenumber', 'certificateno', 'reportnumber', 'cert'],
  productionMethod: ['培育方式', 'method', 'growthmethod', 'productionmethod'],
  certificateType: ['证书类型', '证书机构', 'lab', 'laboratory', 'certificatetype', 'certificationlab'],
  carat: ['重量(ct)', '重量', '克拉', 'carat', 'carats', 'weight', 'weight(ct)', 'ct'],
  measurements: ['尺寸(mm)', '尺寸', 'measurements', 'measurement', 'measurements(mm)'],
  shape: ['形状', 'shape'],
  color: ['颜色', 'color', 'colour'],
  clarity: ['净度', 'clarity'],
  cut: ['切工', 'cut'],
  proportions: ['比率', 'proportions', 'proportion'],
  finish: ['修饰', '修饰度', 'finish'],
  polish: ['抛光', 'polish'],
  symmetry: ['对称', 'symmetry'],
  availability: ['状态', '库存状态', 'availability', 'status'],
  supplierPrice: ['供应商价格', '成本价', '进价', 'supplierprice', 'supplier_price', 'cost'],
  supplierCurrency: ['币种', 'currency'],
  supplierUnit: ['计价单位', 'unit', 'priceunit'],
  imageUrl: ['图片', 'image', 'imageurl', 'photo'],
} as const

type InventoryField = keyof typeof INVENTORY_HEADERS

export interface InventoryImportRow {
  sourceIndex: number | null
  certificateNumber: string
  productionMethod: string
  certificateType: string
  lab: string
  labBranch: string | null
  carat: number
  measurements: string | null
  shape: string
  color: string | null
  clarity: string | null
  cut: string | null
  proportions: string | null
  finish: string | null
  polish: string | null
  symmetry: string | null
  availability: Availability | null
  /** Confidential. Only sent to the admin backend, never to public files. */
  supplierPrice: number | null
  supplierCurrency: string | null
  supplierUnit: PriceUnit | null
  imageUrl: string | null
}

export interface ImportResult<T> {
  rows: T[]
  warnings: string[]
  headerRow: number
}

function findHeader(rows: Row[], dict: Record<string, readonly string[]>, required: string[]) {
  for (let r = 0; r < Math.min(rows.length, 30); r++) {
    const map: Partial<Record<string, number>> = {}
    rows[r].forEach((cell, c) => {
      const h = norm(cell)
      if (!h) return
      for (const [field, names] of Object.entries(dict)) {
        if (map[field] === undefined && names.some((n) => norm(n) === h)) map[field] = c
      }
    })
    if (required.every((f) => map[f] !== undefined)) return { row: r, map }
  }
  return null
}

const SHAPES: Record<string, string> = {
  圆形: 'round', 圆: 'round', round: 'round', 'round brilliant': 'round',
  水滴: 'pear', 梨形: 'pear', pear: 'pear',
  椭圆: 'oval', 椭圆形: 'oval', oval: 'oval',
  马眼: 'marquise', 榄尖: 'marquise', marquise: 'marquise',
  祖母绿: 'emerald', emerald: 'emerald',
  公主方: 'princess', princess: 'princess',
  心形: 'heart', heart: 'heart',
  垫形: 'cushion', 枕形: 'cushion', cushion: 'cushion',
  雷迪恩: 'radiant', radiant: 'radiant',
  阿斯切: 'asscher', asscher: 'asscher',
}

export function normaliseShape(v: string | null): string {
  if (!v) return ''
  const k = v.replace(/\s+/g, '').toLowerCase()
  return SHAPES[k] ?? SHAPES[v.trim().toLowerCase()] ?? v.trim().toLowerCase()
}

const AVAILABILITY: Record<string, Availability> = {
  available: 'available', 现货: 'available', 在库: 'available', 有货: 'available',
  reserved: 'reserved', 预留: 'reserved', 已预订: 'reserved',
  sold: 'sold', 已售: 'sold', 售出: 'sold',
  on_request: 'on_request', 'on request': 'on_request', 待确认: 'on_request',
}

function parseLab(raw: string): { lab: string; branch: string | null } {
  const m = raw.match(/^([A-Za-z]+)\s*(?:\((.+)\))?/)
  if (!m) return { lab: raw, branch: null }
  return { lab: m[1].toUpperCase(), branch: m[2]?.trim() || null }
}

function parseUnit(v: string | null): PriceUnit | null {
  if (!v) return null
  const s = v.toLowerCase()
  if (s.includes('piece') || s.includes('粒') || s.includes('颗') || s.includes('件')) return 'per_piece'
  if (s.includes('carat') || s.includes('ct') || s.includes('克拉')) return 'per_carat'
  return null
}

export function parseInventorySheet(rows: Row[]): ImportResult<InventoryImportRow> {
  const header = findHeader(rows, INVENTORY_HEADERS, ['certificateNumber', 'carat'])
  if (!header) throw new Error('Could not find an inventory header row (needs certificate number and carat columns).')
  const { row: headerRow, map } = header
  const get = (r: Row, f: InventoryField) => (map[f] === undefined ? null : r[map[f]!] ?? null)
  const warnings: string[] = []
  const out: InventoryImportRow[] = []
  const seen = new Set<string>()

  for (let i = headerRow + 1; i < rows.length; i++) {
    const r = rows[i]
    const cert = str(get(r, 'certificateNumber'))
    const carat = num(get(r, 'carat'))
    if (!cert && carat === null) continue // blank line
    if (!cert || carat === null) {
      warnings.push(`Row ${i + 1}: skipped — missing certificate number or carat.`)
      continue
    }
    if (seen.has(cert)) {
      warnings.push(`Row ${i + 1}: duplicate certificate ${cert} skipped.`)
      continue
    }
    seen.add(cert)
    const certType = str(get(r, 'certificateType')) ?? ''
    const { lab, branch } = parseLab(certType)
    const availRaw = str(get(r, 'availability'))
    const supplierPrice = num(get(r, 'supplierPrice'))
    out.push({
      sourceIndex: num(get(r, 'sourceIndex')),
      certificateNumber: cert,
      productionMethod: (str(get(r, 'productionMethod')) ?? '').toUpperCase(),
      certificateType: certType,
      lab,
      labBranch: branch,
      carat,
      measurements: str(get(r, 'measurements')),
      shape: normaliseShape(str(get(r, 'shape'))),
      color: str(get(r, 'color')),
      clarity: str(get(r, 'clarity'))?.toUpperCase() ?? null,
      cut: str(get(r, 'cut')),
      proportions: str(get(r, 'proportions')),
      finish: str(get(r, 'finish')),
      polish: str(get(r, 'polish')),
      symmetry: str(get(r, 'symmetry')),
      availability: availRaw ? AVAILABILITY[availRaw.toLowerCase()] ?? null : null,
      supplierPrice,
      supplierCurrency: supplierPrice !== null ? (str(get(r, 'supplierCurrency')) ?? 'CNY').toUpperCase() : null,
      supplierUnit: supplierPrice !== null ? parseUnit(str(get(r, 'supplierUnit'))) : null,
      imageUrl: str(get(r, 'imageUrl')),
    })
    if (supplierPrice !== null && !parseUnit(str(get(r, 'supplierUnit')))) {
      warnings.push(`Row ${i + 1} (${cert}): supplier price given without a valid unit (per carat / per piece) — it will not be published.`)
    }
  }
  return { rows: out, warnings, headerRow }
}

/* ------------------------------------------------------------------ */
/* Price list (canonical import template)                              */
/* ------------------------------------------------------------------ */

export const PRICE_LIST_COLUMNS = [
  'item_key', 'section', 'method', 'shape', 'size_type', 'size_mm', 'weight_label',
  'weight_min_ct', 'weight_max_ct', 'grade', 'unit', 'currency', 'supplier_price', 'sort_order',
] as const

export interface PriceListImportRow {
  itemKey: string
  section: PriceSection
  method: string
  shape: string
  sizeType: SizeType
  size: string
  weightLabel: string
  weightMin: number | null
  weightMax: number | null
  grade: string
  unit: PriceUnit
  currency: string
  /** Confidential. */
  supplierPrice: number
  sortOrder: number
}

const SECTIONS: PriceSection[] = ['round', 'cvd_fancy', 'hpht_fancy', 'special', 'option']
const UNITS: PriceUnit[] = ['per_carat', 'per_piece', 'per_carat_surcharge']
const SIZE_TYPES: SizeType[] = ['diameter', 'dimensions', 'length']

export function parsePriceListSheet(rows: Row[]): ImportResult<PriceListImportRow> {
  const dict = Object.fromEntries(PRICE_LIST_COLUMNS.map((c) => [c, [c]])) as Record<string, string[]>
  const header = findHeader(rows, dict, ['item_key', 'section', 'supplier_price', 'unit', 'currency'])
  if (!header) {
    throw new Error(`Could not find the price-list header row. Required columns: ${PRICE_LIST_COLUMNS.join(', ')}`)
  }
  const { row: headerRow, map } = header
  const get = (r: Row, f: string) => (map[f] === undefined ? null : r[map[f]!] ?? null)
  const warnings: string[] = []
  const out: PriceListImportRow[] = []
  const seen = new Set<string>()

  for (let i = headerRow + 1; i < rows.length; i++) {
    const r = rows[i]
    const key = str(get(r, 'item_key'))
    if (!key) continue
    const where = `Row ${i + 1} (${key})`
    if (seen.has(key)) { warnings.push(`${where}: duplicate item_key skipped.`); continue }
    const section = str(get(r, 'section')) as PriceSection | null
    const unit = str(get(r, 'unit')) as PriceUnit | null
    const sizeType = (str(get(r, 'size_type')) ?? 'dimensions') as SizeType
    const price = num(get(r, 'supplier_price'))
    const currency = str(get(r, 'currency'))?.toUpperCase() ?? null
    if (!section || !SECTIONS.includes(section)) { warnings.push(`${where}: unknown section "${section}" — skipped.`); continue }
    if (!unit || !UNITS.includes(unit)) { warnings.push(`${where}: unit must be one of ${UNITS.join('/')} — skipped.`); continue }
    if (!SIZE_TYPES.includes(sizeType)) { warnings.push(`${where}: unknown size_type "${sizeType}" — skipped.`); continue }
    if (price === null || price < 0) { warnings.push(`${where}: no valid supplier_price — skipped (shown as Price on Request).`); continue }
    if (!currency || !/^[A-Z]{3}$/.test(currency)) { warnings.push(`${where}: currency must be a 3-letter code — skipped.`); continue }
    seen.add(key)
    out.push({
      itemKey: key,
      section,
      method: (str(get(r, 'method')) ?? '').toUpperCase(),
      shape: normaliseShape(str(get(r, 'shape'))),
      sizeType,
      size: str(get(r, 'size_mm')) ?? '',
      weightLabel: str(get(r, 'weight_label')) ?? '',
      weightMin: num(get(r, 'weight_min_ct')),
      weightMax: num(get(r, 'weight_max_ct')),
      grade: (str(get(r, 'grade')) ?? '').toUpperCase(),
      unit,
      currency,
      supplierPrice: price,
      sortOrder: num(get(r, 'sort_order')) ?? (i - headerRow) * 10,
    })
  }
  return { rows: out, warnings, headerRow }
}
