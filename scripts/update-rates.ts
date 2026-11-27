/**
 * Refreshes src/data/exchange-rates.json (USD-based) used to show prices in AED, USD and
 * the other GCC currencies. Runs before every build in GitHub Actions (daily cron).
 * If the rate service is unreachable the previous file is kept, so builds never fail here.
 * Usage: npm run rates
 */
import fs from 'node:fs'
import path from 'node:path'

const file = path.resolve(__dirname, '..', 'src', 'data', 'exchange-rates.json')
const CODES = ['USD', 'CNY', 'AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR'] as const

async function main() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(15000) })
    const json = (await res.json()) as { result?: string; time_last_update_unix?: number; rates?: Record<string, number> }
    if (json.result !== 'success' || !json.rates) throw new Error('unexpected response')
    const rates: Record<string, number> = {}
    for (const c of CODES) {
      const r = json.rates[c]
      if (!(typeof r === 'number' && r > 0)) throw new Error(`missing rate ${c}`)
      rates[c] = r
    }
    const date = new Date((json.time_last_update_unix ?? Date.now() / 1000) * 1000).toISOString().slice(0, 10)
    fs.writeFileSync(file, JSON.stringify({ base: 'USD', date, source: 'open.er-api.com', rates }, null, 2) + '\n')
    console.log(`✓ exchange rates updated (${date})`)
  } catch (e) {
    console.warn(`! exchange rates not updated, keeping previous file: ${(e as Error).message}`)
  }
}

main()
