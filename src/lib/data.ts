import diamondsJson from '@/data/diamonds.json'
import priceListJson from '@/data/price-list.json'
import type { Diamond, PriceListData } from './types'

export const diamonds = diamondsJson as Diamond[]
export const priceList = priceListJson as PriceListData

export function getDiamond(slug: string): Diamond | undefined {
  return diamonds.find((d) => d.slug === slug)
}

export function featuredDiamonds(n = 4): Diamond[] {
  return [...diamonds].sort((a, b) => b.carat - a.carat).slice(0, n)
}

export function similarDiamonds(d: Diamond, n = 3): Diamond[] {
  return diamonds
    .filter((x) => x.slug !== d.slug)
    .sort((a, b) => Math.abs(a.carat - d.carat) - Math.abs(b.carat - d.carat))
    .slice(0, n)
}
