/**
 * CI helper: refresh src/data/*.json from the Supabase PUBLIC views before building,
 * so statically generated product pages and the sitemap match the live inventory.
 * Uses only the public anon key; the views contain selling prices only.
 * Does nothing if Supabase is not configured.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { mapDiamondRow, mapPriceRow } from '../src/lib/live-data'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const outDir = path.resolve(__dirname, '..', 'src', 'data')

async function main() {
  if (!url || !key) {
    console.log('Supabase not configured — using committed data files.')
    return
  }
  const sb = createClient(url, key, { auth: { persistSession: false } })
  const [d, p] = await Promise.all([
    sb.from('public_diamonds').select('*').order('sort_order'),
    sb.from('public_price_list').select('*').order('sort_order'),
  ])
  if (d.error) throw d.error
  if (p.error) throw p.error

  if (d.data.length) {
    fs.writeFileSync(path.join(outDir, 'diamonds.json'), JSON.stringify(d.data.map(mapDiamondRow), null, 2) + '\n')
    console.log(`✓ ${d.data.length} diamonds from Supabase`)
  }
  if (p.data.length) {
    const prev = JSON.parse(fs.readFileSync(path.join(outDir, 'price-list.json'), 'utf8'))
    const items = p.data.map(mapPriceRow)
    const updated = p.data.reduce((m: string, r: { updated_at: string }) => (r.updated_at > m ? r.updated_at : m), '')
    fs.writeFileSync(
      path.join(outDir, 'price-list.json'),
      JSON.stringify({ ...prev, sourceUpdated: updated.slice(0, 10) || prev.sourceUpdated, generatedAt: new Date().toISOString(), currency: [...new Set(items.map((i) => i.currency))].join(','), items }, null, 2) + '\n',
    )
    console.log(`✓ ${items.length} price rows from Supabase`)
  }
}

main().catch((e) => {
  console.error('Live data pull failed, keeping committed data:', e.message ?? e)
})
