import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import readXlsxFile from 'read-excel-file/node'
import { sellingPrice } from '@/lib/pricing'
import { parseInventorySheet, parsePriceListSheet, type Row } from '@/lib/excel-import'
import diamonds from '@/data/diamonds.json'
import priceList from '@/data/price-list.json'

const root = path.resolve(__dirname, '..')
const privateDir = path.join(root, 'private')

describe('sellingPrice', () => {
  it('applies the factor once to the supplier price', () => {
    expect(sellingPrice(1000, 1.2)).toBe(1200)
    expect(sellingPrice(1310, 1.2)).toBe(1572)
    expect(sellingPrice(20, 1.2)).toBe(24)
    expect(sellingPrice(333.33, 1.2)).toBe(400)
  })
  it('rejects invalid input', () => {
    expect(() => sellingPrice(-1, 1.2)).toThrow()
    expect(() => sellingPrice(NaN, 1.2)).toThrow()
    expect(() => sellingPrice(100, 0.9)).toThrow()
  })
})

describe('public data files', () => {
  it('contain all 26 certified diamonds with unique certificates and slugs', () => {
    expect(diamonds).toHaveLength(26)
    expect(new Set(diamonds.map((d) => d.certificateNumber)).size).toBe(26)
    expect(new Set(diamonds.map((d) => d.slug)).size).toBe(26)
  })
  it('do not invent prices for certified stones without a supplier quotation', () => {
    for (const d of diamonds) expect(d.price).toBeNull()
  })
  it('never contain supplier or cost fields', () => {
    const text = JSON.stringify(diamonds) + JSON.stringify(priceList)
    expect(text).not.toMatch(/supplier|cost|markup|margin/i)
  })
  it('declare currency and unit on every price row', () => {
    for (const i of priceList.items) {
      expect(i.currency).toMatch(/^[A-Z]{3}$/)
      expect(['per_carat', 'per_piece', 'per_carat_surcharge']).toContain(i.unit)
      expect(i.price).toBeGreaterThan(0)
    }
  })
})

describe('inventory Excel parser', () => {
  const file = path.join(root, 'CVD_Diamond_26_Inventory.xlsx')
  it.skipIf(!fs.existsSync(file))('reads all 26 source records and preserves blanks', async () => {
    const rows = (await readXlsxFile(fs.readFileSync(file)))[0].data as Row[]
    const res = parseInventorySheet(rows)
    expect(res.rows).toHaveLength(26)
    expect(res.warnings).toEqual([])
    const first = res.rows[0]
    expect(first).toMatchObject({ certificateNumber: 'P-LG4003', carat: 0.9, color: 'F', clarity: 'VS1', cut: 'EX', proportions: 'EX', finish: 'VG', polish: 'EX', symmetry: 'VG', lab: 'NGTC' })
    const blank = res.rows.find((r) => r.certificateNumber === 'LG666410293')!
    expect(blank.measurements).toBeNull()
    expect(blank.proportions).toBeNull()
  })
})

// Runs only on a machine holding the confidential source (never in public CI).
describe('price list vs confidential supplier source', () => {
  const cfgFile = path.join(privateDir, 'pricing.config.json')
  const plFile = fs.existsSync(privateDir)
    ? fs.readdirSync(privateDir).filter((f) => /^supplier-price-list-.*\.xlsx$/.test(f)).sort().pop()
    : undefined
  it.skipIf(!plFile || !fs.existsSync(cfgFile))('every public price equals supplier price × factor, applied exactly once', async () => {
    const factor = Number(JSON.parse(fs.readFileSync(cfgFile, 'utf8')).markupFactor)
    const rows = (await readXlsxFile(fs.readFileSync(path.join(privateDir, plFile!))))[0].data as Row[]
    const src = parsePriceListSheet(rows)
    expect(src.rows).toHaveLength(priceList.items.length)
    const byKey = new Map(priceList.items.map((i) => [i.key, i]))
    for (const s of src.rows) {
      const pub = byKey.get(s.itemKey)!
      expect(pub, s.itemKey).toBeDefined()
      expect(pub.price, s.itemKey).toBe(Math.round(s.supplierPrice * factor * 100) / 100)
      expect(pub.currency).toBe(s.currency)
      expect(pub.unit).toBe(s.unit)
    }
  })
})
