/**
 * Build the PUBLIC data files consumed by the static website:
 *   src/data/diamonds.json    — certified stones (no supplier cost)
 *   src/data/price-list.json  — price list with SELLING prices only
 *
 * Inputs (local, never committed):
 *   - Inventory Excel   (default: ./CVD_Diamond_26_Inventory.xlsx, or INVENTORY_XLSX)
 *   - Supplier price list Excel in the canonical template
 *                       (default: newest private/supplier-price-list-*.xlsx, or PRICE_LIST_XLSX)
 *   - Markup factor     (PRICE_MARKUP_FACTOR env var, or private/pricing.config.json)
 *
 * Usage: npm run data
 */
import fs from 'node:fs'
import path from 'node:path'
import readXlsxFile from 'read-excel-file/node'
import { parseInventorySheet, parsePriceListSheet, type Row } from '../src/lib/excel-import'
import { sellingPrice } from '../src/lib/pricing'
import { diamondSlug } from '../src/lib/diamond-utils'
import type { Diamond, PriceItem, PriceListData } from '../src/lib/types'

const root = path.resolve(__dirname, '..')
const privateDir = path.join(root, 'private')
const outDir = path.join(root, 'src', 'data')

function markupFactor(): number {
  const env = process.env.PRICE_MARKUP_FACTOR
  if (env) return Number(env)
  const cfg = path.join(privateDir, 'pricing.config.json')
  if (fs.existsSync(cfg)) return Number(JSON.parse(fs.readFileSync(cfg, 'utf8')).markupFactor)
  throw new Error('Markup factor not configured: set PRICE_MARKUP_FACTOR or create private/pricing.config.json')
}

function newestPriceList(): string | null {
  if (process.env.PRICE_LIST_XLSX) return path.resolve(process.env.PRICE_LIST_XLSX)
  if (!fs.existsSync(privateDir)) return null
  const files = fs.readdirSync(privateDir).filter((f) => /^supplier-price-list-.*\.xlsx$/.test(f)).sort()
  return files.length ? path.join(privateDir, files[files.length - 1]) : null
}

async function firstSheet(file: string): Promise<Row[]> {
  const sheets = await readXlsxFile(fs.readFileSync(file))
  return sheets[0].data as Row[]
}

async function main() {
  const factor = markupFactor()
  fs.mkdirSync(outDir, { recursive: true })

  // ---------- Inventory ----------
  const invFile = path.resolve(process.env.INVENTORY_XLSX ?? path.join(root, 'CVD_Diamond_26_Inventory.xlsx'))
  const inv = parseInventorySheet(await firstSheet(invFile))
  inv.warnings.forEach((w) => console.warn('  ⚠ inventory:', w))

  const diamonds: Diamond[] = inv.rows.map((r) => {
    const base = {
      carat: r.carat, shape: r.shape, productionMethod: r.productionMethod, color: r.color,
      clarity: r.clarity, lab: r.lab, certificateNumber: r.certificateNumber,
    }
    // A price is published only when the row carries its own validated supplier quotation.
    const price =
      r.supplierPrice !== null && r.supplierUnit && r.supplierCurrency
        ? { amount: sellingPrice(r.supplierPrice, factor), currency: r.supplierCurrency, unit: r.supplierUnit }
        : null
    return {
      slug: diamondSlug(base),
      sourceIndex: r.sourceIndex,
      certificateNumber: r.certificateNumber,
      productionMethod: r.productionMethod,
      certificateType: r.certificateType,
      lab: r.lab,
      labBranch: r.labBranch,
      carat: r.carat,
      measurements: r.measurements,
      shape: r.shape,
      color: r.color,
      clarity: r.clarity,
      cut: r.cut,
      proportions: r.proportions,
      finish: r.finish,
      polish: r.polish,
      symmetry: r.symmetry,
      // Availability is not stated in the source → ask the customer to confirm.
      availability: r.availability ?? 'on_request',
      price,
      imageUrl: r.imageUrl,
    }
  })
  fs.writeFileSync(path.join(outDir, 'diamonds.json'), JSON.stringify(diamonds, null, 2) + '\n')
  console.log(`✓ ${diamonds.length} diamonds → src/data/diamonds.json (${diamonds.filter((d) => d.price).length} priced, others "Request a Quote")`)

  // ---------- Price list ----------
  const plFile = newestPriceList()
  if (!plFile) {
    console.warn('  ⚠ No private supplier price list found — src/data/price-list.json left unchanged.')
    return
  }
  const pl = parsePriceListSheet(await firstSheet(plFile))
  pl.warnings.forEach((w) => console.warn('  ⚠ price list:', w))
  const updated = (path.basename(plFile).match(/(\d{4}-\d{2})/) ?? [])[1] ?? ''
  const items: PriceItem[] = pl.rows.map((r) => ({
    key: r.itemKey,
    section: r.section,
    method: r.method,
    shape: r.shape,
    sizeType: r.sizeType,
    size: r.size,
    weightLabel: r.weightLabel,
    weightMin: r.weightMin,
    weightMax: r.weightMax,
    grade: r.grade,
    unit: r.unit,
    currency: r.currency,
    price: sellingPrice(r.supplierPrice, factor), // ← markup applied once, from the original supplier price
    sortOrder: r.sortOrder,
  }))
  const data: PriceListData = {
    sourceTitle: 'Lab-grown melee & fancy-shape price list',
    sourceUpdated: updated,
    generatedAt: new Date().toISOString(),
    currency: [...new Set(items.map((i) => i.currency))].join(','),
    items,
  }
  fs.writeFileSync(path.join(outDir, 'price-list.json'), JSON.stringify(data, null, 2) + '\n')
  console.log(`✓ ${items.length} price rows → src/data/price-list.json (selling prices only)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
