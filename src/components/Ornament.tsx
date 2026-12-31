import { useId } from 'react'
import { shape } from '@/components/Geometry'

/* Arabesque ornament, all of it drawn here: a scalloped opening, a running vine for borders, and scrolls that fill the corners.
   Nothing is stretched to fit. A longer side gets more leaves, and a wider opening gets more scallops. */
const n1 = (v: number) => v.toFixed(1)
type P = [number, number]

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

/** One curved leaf, from its stalk at x, y. */
function leaf(x: number, y: number, deg: number, l: number, fat = .34, flip = 1) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number) => `${n1(x + l * (u * c - v * flip * s))} ${n1(y + l * (u * s + v * flip * c))}`
  return `M${p(0, 0)}C${p(.2, -fat)} ${p(.72, -fat * 1.15)} ${p(1, .06)}C${p(.72, fat * .12)} ${p(.4, fat * .75)} ${p(0, 0)}Z`
}
const petal = (x: number, y: number, deg: number, l: number, fat = .26) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number) => `${n1(x + l * (u * c - v * s))} ${n1(y + l * (u * s + v * c))}`; return `M${p(0, 0)}C${p(.3, -fat * 1.3)} ${p(.7, -fat)} ${p(1, 0)}C${p(.7, fat)} ${p(.3, fat * 1.3)} ${p(0, 0)}Z` }

/** Scrolls of vine that turn into each other, four to a repeat. The repeat is 4R wide and high. */
function scrolls(R: number) {
  let vine = '', leaves = ''
  for (const i of [0, 1]) for (const j of [0, 1]) {
    const cx = R + i * 2 * R, cy = R + j * 2 * R, dir = (i + j) % 2 ? -1 : 1, pts: string[] = [], turn = 2.05 * Math.PI, all = turn + Math.PI
    const at = (t: number): [P, number] => { const a = Math.PI + dir * t, r = R * (t < Math.PI ? 1 : 1 - .74 * ((t - Math.PI) / turn) ** .9); return [[cx + r * Math.cos(a), cy + r * Math.sin(a)], (a * 180) / Math.PI + dir * 90] }
    for (let k = 0; k <= 44; k++) pts.push(at((all * k) / 44)[0].map(n1).join(' '))
    vine += `M${pts.join('L')}`
    const [[ex, ey], ed] = at(all)
    for (const q of [-62, 0, 62]) leaves += petal(ex, ey, ed + dir * 25 + q, R * (q ? .3 : .4), .3)
    for (const [t, o, l] of [[.7, -38, .42], [2.2, -38, .42], [3.9, 40, .36], [5.2, -42, .32], [6.6, 44, .3]]) { const [[x, y], d] = at(t); leaves += leaf(x, y, d + dir * o, R * l, .34, o * dir > 0 ? -1 : 1) }
  }
  return { vine, leaves }
}
/** Those scrolls, as something to fill a shape with, from x, y. */
export function Scrolls({ id, R, x, y, color = 'var(--orn)' }: { id: string; R: number; x: number; y: number; color?: string }) {
  const { vine, leaves } = scrolls(R)
  return <pattern id={id} x={x} y={y} width={4 * R} height={4 * R} patternUnits="userSpaceOnUse"><path d={vine} fill="none" style={{ stroke: color }} strokeWidth={Math.max(.7, R * .075)} strokeLinejoin="round" /><path d={leaves} style={{ fill: color }} /></pattern>
}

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
/** The corners between a rectangle and its opening, filled with scrolls that mirror each other. `hole` is the opening's outline. */
export function Corners({ x, y, w, h, hole, R, line = 2, faint = .42 }: { x: number; y: number; w: number; h: number; hole: string; R: number; line?: number; faint?: number }) {
  const id = useId(), cx = x + w / 2, d = `M${x} ${y}H${x + w}V${y + h}H${x}Z${hole}`
  return (
    <g>
      <defs><Scrolls id={`${id}s`} R={R} x={cx} y={y} /><clipPath id={`${id}c`}><path d={d} clipRule="evenodd" /></clipPath></defs>
      <path d={d} fillRule="evenodd" style={{ fill: 'var(--spandrel)' }} />
      <g clipPath={`url(#${id}c)`} opacity={faint}>{[1, -1].map((m) => <g key={m} transform={m < 0 ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}><rect x={cx} y={y} width={w / 2} height={h} fill={`url(#${id}s)`} /></g>)}</g>
      <path d={hole} fill="none" style={{ stroke: 'var(--orn)' }} strokeWidth={line * 2.6} strokeLinejoin="round" /><path d={hole} fill="none" style={{ stroke: 'var(--border-bg)' }} strokeWidth={line} strokeLinejoin="round" />
    </g>
  )
}
