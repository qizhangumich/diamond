export const LOCALES = ['en', 'ar'] as const
export type Locale = (typeof LOCALES)[number]

export type Availability = 'available' | 'reserved' | 'sold' | 'on_request'

/** Public selling price. Never carries supplier cost. */
export interface PublicPrice {
  amount: number
  currency: string
  unit: PriceUnit
}

export type PriceUnit = 'per_carat' | 'per_piece' | 'per_carat_surcharge'

/** One individually certified stone, as shown on the public website. */
export interface Diamond {
  slug: string
  sourceIndex: number | null
  certificateNumber: string
  productionMethod: string // e.g. "CVD"
  certificateType: string // as in source, e.g. "IGI (SH)"
  lab: string // e.g. "IGI", "NGTC"
  labBranch: string | null // e.g. "SH", "广州"
  carat: number
  measurements: string | null
  shape: string // normalised key, e.g. "round"
  color: string | null
  clarity: string | null
  cut: string | null
  proportions: string | null
  finish: string | null
  polish: string | null
  symmetry: string | null
  availability: Availability
  /** null → "Request a Quote". Only set from a validated supplier quotation. */
  price: PublicPrice | null
  imageUrl: string | null
}

export type PriceSection = 'round' | 'cvd_fancy' | 'hpht_fancy' | 'special' | 'option'
export type SizeType = 'diameter' | 'dimensions' | 'length'

/** One row of the public price list (selling price only). */
export interface PriceItem {
  key: string
  section: PriceSection
  method: string // "CVD" | "HPHT" | "" (not stated in source)
  shape: string // normalised key or ""
  sizeType: SizeType
  size: string // mm, as in source, "" if not given
  weightLabel: string
  weightMin: number | null
  weightMax: number | null
  grade: string // "SI" | "VS-VVS" | "" (not stated in source)
  unit: PriceUnit
  currency: string
  price: number
  sortOrder: number
}

export interface PriceListData {
  sourceTitle: string
  sourceUpdated: string // e.g. "2026-11"
  generatedAt: string
  currency: string
  items: PriceItem[]
}
