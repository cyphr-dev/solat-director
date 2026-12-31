import { useId } from 'react'
import { useSize } from '@/components/Hall'
import { cn } from '@/lib/utils'

/* Ornament, all of it drawn here: a scalloped opening, and a running vine for borders.
   Nothing is stretched to fit. A longer side gets more leaves, and a wider opening gets more scallops. */
const n1 = (v: number) => v.toFixed(2)
type P = [number, number]

/** The outline of a star with n points, `r` from its middle to a side, the first side at angle `at`. `lean` is the angle of its lines. */
function shape(cx: number, cy: number, n: number, r: number, at: number, lean: number) {
  const T = Math.tan(Math.PI / n), s = (r * T) / (Math.cos(lean) + Math.sin(lean) * T), R = Math.hypot(r - s * Math.sin(lean), s * Math.cos(lean)), pts: string[] = []
  for (let i = 0; i < n; i++) { const a = at + (i * 2 * Math.PI) / n; pts.push(`${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`, `${n1(cx + R * Math.cos(a + Math.PI / n))} ${n1(cy + R * Math.sin(a + Math.PI / n))}`) }
  return `M${pts.join('L')}Z`
}

/** The line that the points between the scallops stand on: flat in the middle, steep at the sides. */
function guide(w: number, rise: number, lobe: number) {
  const flare = lobe * .34, W = w - flare, c = Math.min(lobe * 1.05, W * .42), tip = c * .52
  const y = (x: number) => tip + Math.max(0, rise - tip) * (1 - Math.sqrt(Math.max(0, 1 - (x / W) ** 2)))
  return { flare, W, c, y }
}
/** How far below its point the opening is wide enough for something of half width x. */
export function drop(x: number, w: number, rise: number, lobe: number) { const g = guide(w, rise, lobe); return x >= g.W ? rise + g.flare * 1.5 : g.y(Math.max(x, g.c)) }
/** A scalloped, pointed opening around x = cx: half width w, its point at `top`, its sides straight from top + rise down to `base`. */
export function opening(cx: number, w: number, top: number, rise: number, base: number, lobe: number) {
  const { flare, W, c, y } = guide(w, rise, lobe), pts: P[] = [], at: number[] = []
  let len = 0
  for (let i = 0; i <= 200; i++) { const a = Math.asin(c / W) + (Math.PI / 2 - Math.asin(c / W)) * (i / 200), p: P = [W * Math.sin(a), y(W * Math.sin(a))]; if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); pts.push(p); at.push(len) }
  const n = Math.max(1, Math.round(len / lobe)), cusps = Array.from({ length: n + 1 }, (_, i) => pts[Math.max(0, at.findIndex((v) => v >= (len * i) / n - .001))]), s = (x: number, yy: number) => `${n1(cx + x)} ${n1(top + yy)}`
  const arc = (a: P, b: P, m: 1 | -1) => { const r = n1(Math.hypot(a[0] - b[0], a[1] - b[1]) * .56); return `A${r} ${r} 0 0 1 ${s(b[0] * m, b[1])}` }
  const yc = cusps[0][1], end = rise + flare * 1.5
  let d = `M${n1(cx - w)} ${n1(base)}V${n1(top + end)}Q${s(-W - flare * .15, rise + flare * .9)} ${s(-W, rise)}`
  for (let i = n; i > 0; i--) d += arc(cusps[i], cusps[i - 1], -1)
  d += `C${s(-c * .8, yc * .3)} ${s(-c * .32, yc * .42)} ${s(0, 0)}C${s(c * .32, yc * .42)} ${s(c * .8, yc * .3)} ${s(c, yc)}`
  for (let i = 0; i < n; i++) d += arc(cusps[i], cusps[i + 1], 1)
  return `${d}Q${s(W + flare * .15, rise + flare * .9)} ${s(w, end)}V${n1(base)}Z`
}

/** One leaf, from its stalk at x, y. */
const petal = (x: number, y: number, deg: number, l: number, fat = .26) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number) => `${n1(x + l * (u * c - v * s))} ${n1(y + l * (u * s + v * c))}`; return `M${p(0, 0)}C${p(.3, -fat * 1.3)} ${p(.7, -fat)} ${p(1, 0)}C${p(.7, fat)} ${p(.3, fat * 1.3)} ${p(0, 0)}Z` }

/** One repeat of the border, 2T long: a vine that winds along, with a palmette in each bend. */
function Vine({ T, color }: { T: number; color: string }) {
  const len = 2 * T, a = T * .24, c = T / 2, w = Array.from({ length: 25 }, (_, i) => `${n1((len * i) / 24)} ${n1(c + a * Math.sin((i / 24) * 2 * Math.PI))}`).join('L')
  const buds = [[len / 4, c + a, -90], [len * .75, c - a, 90]].map(([x, y, d]) => [[0, .58, .24], [-52, .44, .26], [52, .44, .26]].map(([o, l, f]) => petal(x, y, d + o, T * l, f)).join('')).join('')
  return <><path d={`M${w}`} fill="none" style={{ stroke: color }} strokeWidth={Math.max(.8, T * .055)} /><path d={buds} style={{ fill: color }} /></>
}
/** The border along one straight side, from 0, 0 to the right, always with whole palmettes. */
export function Run({ T, len, color = 'var(--orn)' }: { T: number; len: number; color?: string }) {
  const id = useId(), k = len / Math.max(1, Math.round(len / (2 * T))) / (2 * T)
  return len > 0 && <><pattern id={id} width={2 * T} height={T} patternUnits="userSpaceOnUse" patternTransform={`scale(${k} 1)`}><Vine T={T} color={color} /></pattern><rect width={len} height={T} fill={`url(#${id})`} /></>
}
/** A whole frame: the border on four sides, with an eight-pointed star in each corner. */
export function Frame({ x, y, w, h, T, color = 'var(--orn)' }: { x: number; y: number; w: number; h: number; T: number; color?: string }) {
  const W = w - 2 * T, H = h - 2 * T, m = T * .5
  if (W < T || H < T) return null
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <path d={`M0 0H${w}V${h}H0ZM${T} ${T}V${h - T}H${w - T}V${T}Z`} style={{ fill: 'var(--border-bg)' }} fillRule="evenodd" />
      <g opacity=".8">
        <g transform={`translate(${T} 0)`}><Run T={T} len={W} color={color} /></g><g transform={`translate(${w - T} ${h}) rotate(180)`}><Run T={T} len={W} color={color} /></g>
        <g transform={`translate(${w} ${T}) rotate(90)`}><Run T={T} len={H} color={color} /></g><g transform={`translate(0 ${h - T}) rotate(-90)`}><Run T={T} len={H} color={color} /></g>
        {[[m, m], [w - m, m], [m, h - m], [w - m, h - m]].map(([a, b]) => <g key={`${a} ${b}`} style={{ stroke: color, fill: color }}><path d={shape(a, b, 8, T * .34, 0, Math.PI / 4)} fill="none" style={{ fill: 'none' }} strokeWidth={Math.max(.8, T * .05)} /><path d={shape(a, b, 8, T * .15, Math.PI / 8, Math.PI / 4)} stroke="none" /></g>)}
      </g>
      <path d={`M0 0H${w}V${h}H0ZM${T} ${T}H${w - T}V${h - T}H${T}ZM${T} 0V${T}H0M${w - T} 0V${T}H${w}M${T} ${h}V${h - T}H0M${w - T} ${h}V${h - T}H${w}`} fill="none" style={{ stroke: color }} strokeWidth={Math.max(1, T * .05)} />
    </g>
  )
}
/** The plain corners between a rectangle and its opening, and the double line around the opening. `hole` is its outline. */
export const Corners = ({ x, y, w, h, hole, line = 2 }: { x: number; y: number; w: number; h: number; hole: string; line?: number }) => (
  <g strokeLinejoin="round">
    <path d={`M${x} ${y}H${x + w}V${y + h}H${x}Z${hole}`} fillRule="evenodd" style={{ fill: 'var(--corner)' }} />
    <path d={hole} fill="none" style={{ stroke: 'var(--orn)' }} strokeWidth={line * 2.6} /><path d={hole} fill="none" style={{ stroke: 'var(--border-bg)' }} strokeWidth={line} />
  </g>
)

/** A thin straight border across its parent. */
export function Border({ T, className }: { T: number; className?: string }) {
  const [ref, { w }] = useSize<HTMLDivElement>()
  return <div ref={ref} aria-hidden="true" className={cn('overflow-hidden', className)} style={{ height: T }}>{w > 0 && <svg width={w} height={T} className="block"><Run T={T} len={w} color="var(--pg-fill)" /><path d={`M0 .5H${w}M0 ${T - .5}H${w}`} style={{ stroke: 'var(--pg-fill)' }} /></svg>}</div>
}
/** A very fine grain, which keeps a soft gradient from showing bands. */
export const Grain = ({ id, w, h }: { id: string; w: number; h: number }) => <><filter id={id} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.38" /></filter><rect width={w} height={h} filter={`url(#${id})`} opacity=".16" /></>
