/**
 * Vector illustration of a round brilliant diamond (top view), drawn from real
 * facet geometry: octagonal table, 8 star facets, 8 bezel (kite) facets and
 * 16 upper-girdle facets. It is decorative and always labelled as an illustration —
 * never presented as a photograph of a particular certified stone.
 */
type Variant = 'light' | 'dark'

const R = 100
const P = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [+(r * Math.sin(a)).toFixed(2), +(-r * Math.cos(a)).toFixed(2)]
}
const poly = (pts: [number, number][]) => pts.map((p) => p.join(',')).join(' ')

const TABLE = 0.56 * R
const STAR = 0.79 * R

function facets() {
  const out: { pts: string; kind: 'table' | 'star' | 'kite' | 'girdle'; i: number }[] = []
  const T = (k: number) => P(TABLE, 22.5 + 45 * k)
  const S = (k: number) => P(STAR, 45 * k)
  const G = (deg: number) => P(R, deg)
  out.push({ pts: poly(Array.from({ length: 8 }, (_, k) => T(k))), kind: 'table', i: 0 })
  for (let k = 0; k < 8; k++) {
    out.push({ pts: poly([T(k - 1), S(k), T(k)]), kind: 'star', i: k })
    out.push({ pts: poly([T(k), S(k), G(22.5 + 45 * k), S(k + 1)]), kind: 'kite', i: k })
    out.push({ pts: poly([S(k), G(45 * k - 22.5), G(45 * k)]), kind: 'girdle', i: 2 * k })
    out.push({ pts: poly([S(k), G(45 * k), G(45 * k + 22.5)]), kind: 'girdle', i: 2 * k + 1 })
  }
  return out
}
const FACETS = facets()

// Deterministic light pattern — gives the "fire" without randomness between renders.
const LIGHT = [0.95, 0.55, 0.8, 0.35, 0.9, 0.45, 0.7, 0.3, 0.85, 0.5, 0.75, 0.4, 0.92, 0.6, 0.65, 0.38]

export function DiamondArt({
  className,
  variant = 'light',
  title,
  sparkle = true,
}: {
  className?: string
  variant?: Variant
  title: string
  sparkle?: boolean
}) {
  const dark = variant === 'dark'
  const base = dark ? '#2a2926' : '#ffffff'
  const tint = dark ? '#d9d3c8' : '#cfd6dc'
  const stroke = dark ? '#c4a46a' : '#b39662'
  const id = `dg-${variant}`
  return (
    <svg viewBox="-118 -118 236 236" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={dark ? '#4a463f' : '#ffffff'} />
          <stop offset="100%" stopColor={base} />
        </radialGradient>
        <linearGradient id={`${id}-tbl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={dark ? '#f4efe6' : '#ffffff'} stopOpacity={dark ? 0.25 : 1} />
          <stop offset="100%" stopColor={tint} stopOpacity={dark ? 0.08 : 0.5} />
        </linearGradient>
      </defs>
      <circle r={R + 2} fill={`url(#${id}-glow)`} />
      {FACETS.map((f, n) => {
        let fill = tint
        let op = 0.2
        if (f.kind === 'table') {
          fill = `url(#${id}-tbl)`
          op = 1
        } else if (f.kind === 'star') {
          op = (dark ? 0.12 : 0.22) + LIGHT[f.i] * (dark ? 0.15 : 0.25)
        } else if (f.kind === 'kite') {
          op = (dark ? 0.08 : 0.1) + LIGHT[(f.i + 3) % 16] * (dark ? 0.22 : 0.4)
        } else {
          op = (dark ? 0.05 : 0.08) + LIGHT[(f.i + 7) % 16] * (dark ? 0.25 : 0.45)
        }
        return <polygon key={n} points={f.pts} fill={fill} fillOpacity={op} stroke={stroke} strokeWidth={0.55} strokeLinejoin="round" />
      })}
      <circle r={R} fill="none" stroke={stroke} strokeWidth={1.1} />
      <circle r={R + 6} fill="none" stroke={stroke} strokeWidth={0.4} strokeOpacity={0.6} />
      {sparkle && (
        <g fill={dark ? '#f4efe6' : '#ffffff'} stroke={stroke} strokeWidth={0.3}>
          <path d="M-38,-52 l3,-11 l3,11 l11,3 l-11,3 l-3,11 l-3,-11 l-11,-3 z" />
          <path d="M52,30 l2,-7 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 z" />
        </g>
      )}
    </svg>
  )
}

/** Small outline icons for price-list shape headers. */
export function ShapeIcon({ shape, className }: { shape: string; className?: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round' as const }
  let d: React.ReactNode
  switch (shape) {
    case 'pear':
      d = <path d="M12 2 C 6 9, 4 13, 4 16 a8 8 0 0 0 16 0 c0 -3 -2 -7 -8 -14z" {...common} />
      break
    case 'oval':
      d = <ellipse cx="12" cy="12" rx="6.5" ry="10" {...common} />
      break
    case 'marquise':
      d = <path d="M12 1.5 C 19 7, 19 17, 12 22.5 C 5 17, 5 7, 12 1.5z" {...common} />
      break
    case 'emerald':
      d = <path d="M8 2h8l3 3v14l-3 3H8l-3-3V5z M9 5h6v14H9z" {...common} />
      break
    case 'princess':
      d = <path d="M3 3h18v18H3z M3 3l18 18 M21 3L3 21" {...common} />
      break
    case 'heart':
      d = <path d="M12 21 L3.5 11.5 a5 5 0 0 1 8.5 -5.5 a5 5 0 0 1 8.5 5.5z" {...common} />
      break
    case 'straight_baguette':
      d = <path d="M8 2h8v20H8z M10 4h4v16h-4z" {...common} />
      break
    case 'tapered_baguette':
      d = <path d="M7 2h10l-2 20H9z" {...common} />
      break
    case 'cross_set':
      d = <path d="M9.5 2h5v6h6v5h-6v9h-5v-9h-6V8h6z" {...common} />
      break
    case 'clover':
      d = (
        <g {...common}>
          <circle cx="12" cy="7" r="4" />
          <circle cx="12" cy="17" r="4" />
          <circle cx="7" cy="12" r="4" />
          <circle cx="17" cy="12" r="4" />
        </g>
      )
      break
    default:
      d = (
        <g {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2v4 M12 18v4 M2 12h4 M18 12h4 M8 8l8 8 M16 8l-8 8" strokeOpacity="0.5" />
        </g>
      )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {d}
    </svg>
  )
}
