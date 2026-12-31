import { useId } from 'react'
import { useSize } from '@/components/Hall'
import { cn } from '@/lib/utils'

/* Islamic geometric patterns, drawn the traditional way: a grid of regular polygons, and two lines that cross in the middle of every side. */
const n1 = (v: number) => v.toFixed(2)
/** The lines inside one polygon with n sides, `r` from its middle to a side, the first side at angle `at`. `lean` is the angle of the lines. */
function star(cx: number, cy: number, n: number, r: number, at: number, lean: number) {
  const T = Math.tan(Math.PI / n), s = (r * T) / (Math.cos(lean) + Math.sin(lean) * T), px = r - s * Math.sin(lean), py = s * Math.cos(lean)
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
function twelve(L: number) {
  const a = L / 4.7320508, H = L * Math.sqrt(3), lean = 60 * DEG, big = a * 1.8660254, hex = a * .8660254
  const at = [[0, 0], [L, 0], [0, H], [L, H], [L / 2, H / 2]], h3 = L / Math.sqrt(3)
  let lines = '', stars = ''
  for (const [x, y] of at) { lines += star(x, y, 12, big, 0, lean); stars += shape(x, y, 12, big, 0, lean) }
  for (const [x, y] of [[L / 2, h3 / 2], [0, H / 2 - h3 / 2], [L, H / 2 - h3 / 2], [0, H / 2 + h3 / 2], [L, H / 2 + h3 / 2], [L / 2, H - h3 / 2]]) lines += star(x, y, 6, hex, 30 * DEG, lean)
  for (const [x, y, t] of [[L / 2, 0, 0], [L / 2, H, 0], [0, H / 2, 0], [L, H / 2, 0], [L / 4, H / 4, 60], [L * .75, H * .75, 60], [L * .75, H / 4, 120], [L / 4, H * .75, 120]]) lines += star(x, y, 4, a / 2, t * DEG, lean)
  return { w: L, h: H, lines, stars }
}
/** That pattern, as something to fill a shape with. A star stands at x, y. */
export function Weave({ id, L, x = 0, y = 0, line, width = 1, fill }: { id: string; L: number; x?: number; y?: number; line: string; width?: number; fill?: string }) {
  const t = twelve(L)
  return <pattern id={id} x={x} y={y} width={t.w} height={t.h} patternUnits="userSpaceOnUse">{fill && <path d={t.stars} style={{ fill }} />}<path d={t.lines} fill="none" strokeWidth={width} strokeLinejoin="round" style={{ stroke: line }} /></pattern>
}

/** A thin straight border across its parent, always with whole stars. */
export function Border({ T, className }: { T: number; className?: string }) {
  const [ref, { w }] = useSize<HTMLDivElement>(), id = useId(), k = w / Math.max(1, Math.round(w / T)) / T, c = T / 2, line = { stroke: 'var(--pg-fill)', fill: 'none' }
  return (
    <div ref={ref} aria-hidden="true" className={cn('overflow-hidden', className)} style={{ height: T }}>{w > 0 && <svg width={w} height={T} className="block">
      <defs><pattern id={id} width={T} height={T} patternUnits="userSpaceOnUse" patternTransform={`scale(${k} 1)`}><path d={shape(c, c, 8, c, 0, 45 * DEG)} style={line} strokeWidth=".8" /><path d={shape(c, c, 8, T * .2, 22.5 * DEG, 45 * DEG)} style={{ fill: 'var(--cue)' }} /></pattern></defs>
      <rect width={w} height={T} fill={`url(#${id})`} /><path d={`M0 .5H${w}M0 ${T - .5}H${w}`} style={line} />
    </svg>}</div>
  )
}
/** A very fine grain, which keeps a soft gradient from showing bands. */
export const Grain = ({ id, w, h }: { id: string; w: number; h: number }) => <><filter id={id} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.38" /></filter><rect width={w} height={h} filter={`url(#${id})`} opacity=".16" /></>
