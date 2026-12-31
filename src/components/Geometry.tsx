import { Run } from '@/components/Ornament'
import { useSize } from '@/components/Hall'
import { cn } from '@/lib/utils'

/* Islamic geometric patterns, drawn the traditional way: a grid of regular polygons, and two lines that cross in the middle of every side. */
const n1 = (v: number) => v.toFixed(2)
/** The closed outline of the same star, to fill. */
export function shape(cx: number, cy: number, n: number, r: number, at: number, lean: number) {
  const T = Math.tan(Math.PI / n), s = (r * T) / (Math.cos(lean) + Math.sin(lean) * T), R = Math.hypot(r - s * Math.sin(lean), s * Math.cos(lean)), pts: string[] = []
  for (let i = 0; i < n; i++) { const a = at + (i * 2 * Math.PI) / n; pts.push(`${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`, `${n1(cx + R * Math.cos(a + Math.PI / n))} ${n1(cy + R * Math.sin(a + Math.PI / n))}`) }
  return `M${pts.join('L')}Z`
}
/** A thin straight border across its parent. */
export function Border({ T, className }: { T: number; className?: string }) {
  const [ref, { w }] = useSize<HTMLDivElement>()
  return <div ref={ref} aria-hidden="true" className={cn('overflow-hidden', className)} style={{ height: T }}>{w > 0 && <svg width={w} height={T} className="block"><Run T={T} len={w} color="var(--pg-fill)" /><path d={`M0 .5H${w}M0 ${T - .5}H${w}`} style={{ stroke: 'var(--pg-fill)' }} /></svg>}</div>
}
/** A very fine grain, which keeps a soft gradient from showing bands. */
export const Grain = ({ id, w, h }: { id: string; w: number; h: number }) => <><filter id={id} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.38" /></filter><rect width={w} height={h} filter={`url(#${id})`} opacity=".16" /></>
