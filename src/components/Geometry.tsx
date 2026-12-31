import { useId, type ReactNode } from 'react'
import { useSize } from '@/components/Hall'
import { cn } from '@/lib/utils'

/* DRAFT. Islamic geometric patterns, drawn the traditional way: a grid of regular polygons, and two lines that cross in the middle of every side.
   ?g=a keeps the arches and the sky. ?g=b replaces the arches too. */
export const GEO = new URLSearchParams(location.search).get('g') as 'a' | 'b' | null

const n1 = (v: number) => v.toFixed(2)
/** The lines inside one polygon with n sides, `r` from its middle to a side, the first side at angle `at`. `lean` is the angle of the lines, `far` how many sides they reach. */
function star(cx: number, cy: number, n: number, r: number, at: number, lean: number, far = 1) {
  const T = Math.tan((far * Math.PI) / n), s = (r * T) / (Math.cos(lean) + Math.sin(lean) * T), px = r - s * Math.sin(lean), py = s * Math.cos(lean)
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = at + (i * 2 * Math.PI) / n, c = Math.cos(a), k = Math.sin(a), p = (x: number, y: number) => `${n1(cx + x * c - y * k)} ${n1(cy + x * k + y * c)}`
    d += `M${p(px, py)}L${p(r, 0)}L${p(px, -py)}`
  }
  return d
}
/** The closed outline of the same star, to fill. */
function shape(cx: number, cy: number, n: number, r: number, at: number, lean: number) {
  const T = Math.tan(Math.PI / n), s = (r * T) / (Math.cos(lean) + Math.sin(lean) * T), R = Math.hypot(r - s * Math.sin(lean), s * Math.cos(lean)), pts: string[] = []
  for (let i = 0; i < n; i++) { const a = at + (i * 2 * Math.PI) / n; pts.push(`${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`, `${n1(cx + R * Math.cos(a + Math.PI / n))} ${n1(cy + R * Math.sin(a + Math.PI / n))}`) }
  return `M${pts.join('L')}Z`
}
const DEG = Math.PI / 180

/** Twelve-pointed stars, on a grid of twelve-, six- and four-sided shapes. One repeat is L wide and L√3 high. */
export function twelve(L: number, calm = GEO === 'a') {
  const a = L / 4.7320508, H = L * Math.sqrt(3), lean = 60 * DEG, big = a * 1.8660254, hex = a * .8660254
  const at = [[0, 0], [L, 0], [0, H], [L, H], [L / 2, H / 2]], h3 = L / Math.sqrt(3)
  let lines = '', stars = ''
  for (const [x, y] of at) { lines += star(x, y, 12, big, 0, lean, 1) + (calm ? '' : star(x, y, 12, big, 0, lean, 4)); stars += shape(x, y, 12, big, 0, lean) }
  for (const [x, y] of [[L / 2, h3 / 2], [0, H / 2 - h3 / 2], [L, H / 2 - h3 / 2], [0, H / 2 + h3 / 2], [L, H / 2 + h3 / 2], [L / 2, H - h3 / 2]]) lines += star(x, y, 6, hex, 30 * DEG, lean)
  for (const [x, y, t] of [[L / 2, 0, 0], [L / 2, H, 0], [0, H / 2, 0], [L, H / 2, 0], [L / 4, H / 4, 60], [L * .75, H * .75, 60], [L * .75, H / 4, 120], [L / 4, H * .75, 120]]) lines += star(x, y, 4, a / 2, t * DEG, lean)
  return { w: L, h: H, lines, stars }
}
export function Weave({ id, L, x = 0, y = 0, line, width = 1, fill }: { id: string; L: number; x?: number; y?: number; line: string; width?: number; fill?: string }) {
  const t = twelve(L)
  return <pattern id={id} x={x} y={y} width={t.w} height={t.h} patternUnits="userSpaceOnUse">{fill && <path d={t.stars} style={{ fill }} />}<path d={t.lines} fill="none" strokeWidth={width} strokeLinejoin="round" style={{ stroke: line }} /></pattern>
}

/** One repeat of a border: an eight-pointed star with its lines running on into the next. */
function Knot({ T, line, gem, ground }: { T: number; line: string; gem: string; ground?: string }) {
  const lean = 67.5 * DEG, c = T / 2, w = Math.max(.8, T / 22)
  return <>{ground && <rect width={T + .3} height={T} style={{ fill: ground }} />}<path d={shape(c, c, 8, T / 2, 0, 45 * DEG)} style={{ stroke: line, fill: 'none' }} strokeWidth={w} />{GEO === 'b' && <path d={star(c, c, 8, T / 2, 0, lean, 3)} fill="none" style={{ stroke: line }} strokeWidth={w * .8} />}<path d={shape(c, c, 8, T * .2, 22.5 * DEG, 45 * DEG)} style={{ fill: gem }} /></>
}
export interface Ink { line: string; gem: string; ground?: string }
/** A straight border that fills its parent's width or height, always with whole stars. */
export function Border({ T, ink, className, upright }: { T: number; ink: Ink; className?: string; upright?: boolean }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), len = upright ? h : w, n = Math.max(1, Math.round(len / T)), k = len / n / T
  return <div ref={ref} aria-hidden="true" className={cn('shrink-0 overflow-hidden', className)} style={upright ? { width: T } : { height: T }}>{len > 0 && <svg width={upright ? T : len} height={upright ? len : T} className="block size-full"><defs><pattern id={id} width={T} height={T} patternUnits="userSpaceOnUse" patternTransform={upright ? `scale(1 ${k})` : `scale(${k} 1)`}><Knot T={T} {...ink} /></pattern></defs><rect width="100%" height="100%" fill={`url(#${id})`} /><path d={upright ? `M.5 0V${len}M${T - .5} 0V${len}` : `M0 .5H${len}M0 ${T - .5}H${len}`} style={{ stroke: ink.line }} /></svg>}</div>
}
/** The same border on all four sides, with a larger star in each corner. Fills its parent. */
export function Frame({ T, ink, inside, className }: { T: number; ink: Ink; inside?: string; className?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), W = w - 2 * T, H = h - 2 * T, a = W / Math.max(1, Math.round(W / T)) / T, b = H / Math.max(1, Math.round(H / T)) / T
  return (
    <div ref={ref} aria-hidden="true" className={cn('absolute inset-0 -z-10', className)}>{w > 0 && <svg width={w} height={h} className="block overflow-visible">
      <defs><pattern id={`${id}h`} x={0} width={T} height={T} patternUnits="userSpaceOnUse" patternTransform={`translate(${T} 0) scale(${a} 1)`}><Knot T={T} {...ink} /></pattern><pattern id={`${id}v`} width={T} height={T} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${T}) scale(1 ${b})`}><Knot T={T} {...ink} /></pattern></defs>
      {inside && <rect x={T / 2} y={T / 2} width={w - T} height={h - T} style={{ fill: inside }} />}
      {[0, h - T].map((y) => <g key={y} transform={`translate(0 ${y})`}><rect x={T} width={W} height={T} fill={`url(#${id}h)`} /></g>)}
      {[0, w - T].map((x) => <g key={x} transform={`translate(${x} 0)`}><rect y={T} width={T} height={H} fill={`url(#${id}v)`} /></g>)}
      <path d={`M.5 .5H${w - .5}V${h - .5}H.5ZM${T} ${T}H${w - T}V${h - T}H${T}Z`} fill="none" style={{ stroke: ink.line }} />
      {[[T / 2, T / 2], [w - T / 2, T / 2], [T / 2, h - T / 2], [w - T / 2, h - T / 2]].map(([x, y]) => <g key={`${x} ${y}`}><path d={shape(x, y, 8, T * .92, 0, 45 * DEG)} style={{ fill: ink.ground ?? 'var(--s0)', stroke: ink.line }} strokeWidth={1.2} /><path d={star(x, y, 8, T * .92, 0, 67.5 * DEG, 3)} fill="none" style={{ stroke: ink.line }} /><path d={shape(x, y, 8, T * .4, 22.5 * DEG, 45 * DEG)} style={{ fill: ink.gem }} /></g>)}
    </svg>}</div>
  )
}
/** Small stars set along a pointed arch, evenly spaced. The curve is the one of `arch`. */
export function StarsOnArch({ cx, w, spring, apex, base, size, ink }: { cx: number; w: number; spring: number; apex: number; base: number; size: number; ink: Ink }) {
  const h = spring - apex, P = [[-w, spring], [-w, spring - h * .52], [-w * .5, apex + h * .2], [0, apex]], pts: [number, number][] = []
  for (let y = base; y > spring; y -= 2) pts.push([-w, y])
  for (let t = 0; t <= 1.0001; t += .005) { const u = 1 - t, f = (i: number) => u ** 3 * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t ** 3 * P[3][i]; pts.push([f(0), f(1)]) }
  pts.reverse()
  let len = 0; const at = pts.map((p, i) => (len += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), n = Math.round(len / (size * 2.6)), step = len / n
  const spots = Array.from({ length: n }, (_, i) => pts[at.findIndex((v) => v >= i * step - .01)])
  return <>{spots.flatMap(([x, y], i) => (i ? [x, -x] : [0]).map((q) => <path key={`${i} ${q}`} d={shape(cx + q, y, 8, size * .4, 0, 45 * DEG)} style={{ fill: ink.gem }} />))}</>
}
/** A very fine grain, which keeps a soft gradient from showing bands. */
export const Grain = ({ id, w, h }: { id: string; w: number; h: number }) => <><filter id={id} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.38" /></filter><rect width={w} height={h} filter={`url(#${id})`} opacity=".16" /></>
/** A number in an eight-pointed star, like the mark at the end of an ayah. */
export const StarBadge = ({ on, children }: { on: boolean; children: ReactNode }) => <span aria-hidden="true" className={cn('relative grid size-10 shrink-0 place-content-center font-bold', on && 'text-primary-foreground')}><svg viewBox="0 0 40 40" className={cn('absolute inset-0 size-full', on ? 'fill-primary' : 'fill-foreground/12')}><path d={shape(20, 20, 8, 19, 22.5 * DEG, 45 * DEG)} /></svg><span className="relative">{children}</span></span>
