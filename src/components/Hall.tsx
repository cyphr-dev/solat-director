import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Body } from '@/components/Figure'
import { cn } from '@/lib/utils'
import type { Pose } from '@/lib/solat'
import type { Masjid } from '@/lib/sky'
import { Border, Frame, GEO, Grain, StarsOnArch, Weave } from '@/components/Geometry'

/** A pointed arch around the line x = cx: half width w, sides that rise from `base` to `spring`, and the point at `apex`. */
export function arch(cx: number, w: number, spring: number, apex: number, base: number) {
  const h = spring - apex, n = (v: number) => v.toFixed(1)
  return `M${n(cx - w)} ${n(base)}V${n(spring)}C${n(cx - w)} ${n(spring - h * .52)} ${n(cx - w * .5)} ${n(apex + h * .2)} ${n(cx)} ${n(apex)}C${n(cx + w * .5)} ${n(apex + h * .2)} ${n(cx + w)} ${n(spring - h * .52)} ${n(cx + w)} ${n(spring)}V${n(base)}Z`
}
/** How far below the point the arch is wide enough for something of half width x. */
function dropFor(x: number, w: number, rise: number) {
  if (x >= w) return rise
  for (let t = 0; t < 1; t += .02) {
    const u = 1 - t
    if (3 * u * t * t * w + 3 * u * u * t * w * .5 + t ** 3 * w >= x) return rise * (3 * u * u * t * .2 + 3 * u * t * t * .48 + t ** 3)
  }
  return rise
}

export function useSize<E extends HTMLElement>() {
  const ref = useRef<E>(null), [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current!, read = () => setSize((o) => (o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight }))
    read()
    const ro = new ResizeObserver(read); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/** The same stars every time, so they never jump when the page changes size. The night skies show them. */
export function Stars({ w, h, n, seed = 7 }: { w: number; h: number; n: number; seed?: number }) {
  let r = seed
  const roll = (m: number) => (r = (r * 16807) % 2147483647) % m
  return <g className="stars">{Array.from({ length: n }, (_, i) => { const x = roll(1000) * w / 1000, y = roll(1000) * h / 1000, k = roll(10); return <circle key={i} cx={x} cy={y} r={.7 + k / 9} fill="#fff" opacity={.35 + (k % 6) / 10} /> })}</g>
}

const TONE: Record<string, string> = { f: 'color-mix(in srgb, var(--s2) 55%, var(--fig))', n: 'var(--fig)', g: 'color-mix(in srgb, var(--s3) 88%, var(--fig))' }
export function MasjidShape({ masjid }: { masjid: Masjid }) {
  return <g className="masjid">{masjid.layers.map((l, i) => <path key={i} d={l.d} opacity={l.o} style={l.w ? { fill: 'none', stroke: TONE[l.c], strokeWidth: l.w } : { fill: TONE[l.c] }} />)}</g>
}
const Sky = ({ at = [0, .5, .84, 1] }: { at?: number[] }) => <>{at.map((o, i) => <stop key={i} offset={o} style={{ stopColor: `var(--s${i})` }} />)}</>

const WALLS = [[1.39, 1.297, -136, -64], [1.18, 1.137, -60, -28], [1, 1, 0, 0]] // half width and point of each arch, on a wide screen and on a phone
/** A hall of arches that opens on the sky, with a masjid on the horizon. `sky` is written in the opening and `floor` below the horizon.
    The arches are drawn around the words, whatever their language, length and size. */
type HallProps = { masjid: Masjid; header?: ReactNode; sky: ReactNode; floor?: ReactNode; className?: string; room: string; behind?: boolean }
export const Hall = (p: HallProps) => (GEO === 'b' ? <Page {...p} /> : <Arches {...p} />)
function Arches({ masjid, header, sky, floor, className, room, behind }: { masjid: Masjid; header?: ReactNode; sky: ReactNode; floor?: ReactNode; className?: string; room: string; /** the masjid may rise behind the last of the words */ behind?: boolean }) {
  const [ref, { w: W, h: H }] = useSize<HTMLDivElement>(), verse = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), id = useId()
  const [m, setM] = useState({ top: 0, pad: 0, end: 0, hor: 0 })
  const phone = Math.min(1, Math.max(0, (1440 - W) / 1050)) // 0 on a wide screen, 1 on a phone
  const w = Math.min(W * .467, 182 + (W - 390) * .278), rise = Math.min(w * (.65 + .58 * phone), H * .42 || 1e4)
  const thick = 13 + 17 * (1 - phone), apex = m.top + (header ? 14 * phone : Math.min(w * .14, H * .07))
  useLayoutEffect(() => {
    const v = verse.current!, g = ground.current!
    const read = () => {
      if (!v.offsetWidth) return
      let pad = apex - v.offsetTop + 12
      for (const el of v.children as HTMLCollectionOf<HTMLElement>) {
        if (!el.offsetWidth) continue // left out on a small screen
        const r = document.createRange(); r.selectNodeContents(el)
        const b = [...r.getClientRects()].map((x) => (el.closest('[data-rot="90"], [data-rot="270"]') ? x.height : x.width)) // the solat screen may be turned
        const half = Math.min(el.offsetWidth, Math.max(0, ...b)) / 2 + w * .05 + thick * .6
        pad = Math.max(pad, apex + dropFor(half, w, rise) - v.offsetTop - (el.offsetTop - (v.firstElementChild as HTMLElement).offsetTop))
      }
      const now = { top: v.offsetTop, pad: Math.round(pad), end: v.offsetTop + v.offsetHeight, hor: g.offsetTop + g.offsetHeight }
      setM((o) => (o.top === now.top && Math.abs(o.pad - now.pad) < 2 && o.end === now.end && o.hor === now.hor ? o : now))
    }
    read()
    const ro = new ResizeObserver(read); ro.observe(v); ro.observe(g); for (const el of v.children) ro.observe(el)
    return () => ro.disconnect()
  }, [W, H, apex, w, rise, thick, sky])
  const { hor, end } = m, cx = W / 2, spring = apex + rise
  const over = behind && !document.documentElement.hasAttribute('data-contrast') ? Math.max(0, Math.min((end - apex) * .5, H * .2)) : 0
  const said = Math.min(over ? .95 : .8, Math.max(.5, (end - apex) / (hor - apex || 1))) // the bright low sky starts below the words
  const L = 128 + 72 * (1 - phone)
  const k = Math.max(0, Math.min((hor - end - 6 + over) / 215, w * .9 / 220, .94 * Math.max(1, W / 1440)))
  return (
    <div ref={ref} className={cn('relative isolate flex flex-col overflow-hidden', className)}>
      {hor > 0 && <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="absolute inset-0 -z-10">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1={apex} x2="0" y2={hor} gradientUnits="userSpaceOnUse"><Sky at={GEO ? [0, said * .8, said + (1 - said) * .62, 1.12] : [0, said, said + (1 - said) * .66, 1]} /></linearGradient>
          <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${cx} ${hor}) scale(${w * 1.05} ${Math.max(1, Math.min(w * .47, (hor - end + 14) * (GEO ? 1.35 : 1)))})`}><stop offset="0" style={{ stopColor: 'var(--s3)', stopOpacity: GEO ? .6 : .95 }} /><stop offset=".35" style={{ stopColor: 'var(--s3)', stopOpacity: 'var(--glow)' }} /><stop offset="1" style={{ stopColor: 'var(--s3)', stopOpacity: 0 }} /></radialGradient>
          <linearGradient id={`${id}f`} x1="0" y1={hor} x2="0" y2={H} gradientUnits="userSpaceOnUse"><stop offset="0" style={{ stopColor: 'var(--f1)' }} /><stop offset=".42" style={{ stopColor: 'var(--g)' }} /></linearGradient>
          <linearGradient id={`${id}p`} x1="0" y1={hor} x2="0" y2={hor + (H - hor) * .62} gradientUnits="userSpaceOnUse"><stop offset="0" style={{ stopColor: 'var(--edge)', stopOpacity: 'var(--spill)' }} /><stop offset="1" style={{ stopColor: 'var(--edge)', stopOpacity: 0 }} /></linearGradient>
          <linearGradient id={`${id}e`} x1="0" y1={apex - 100} x2="0" y2={hor} gradientUnits="userSpaceOnUse"><stop offset="0" style={{ stopColor: 'var(--edge)', stopOpacity: .12 }} /><stop offset="1" style={{ stopColor: 'var(--edge)', stopOpacity: .95 }} /></linearGradient>
          {WALLS.map((_, i) => <linearGradient key={i} id={`${id}w${i}`} x1="0" y1="0" x2="0" y2={hor} gradientUnits="userSpaceOnUse"><stop offset="0" style={{ stopColor: `var(--w${i})` }} /><stop offset="1" style={{ stopColor: `var(--w${Math.min(i + 1, 2)})` }} /></linearGradient>)}
          <linearGradient id={`${id}b`} x1="0" y1={end - 10} x2="0" y2={end + (hor - end) * .7} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity={over ? .2 : 1} /><stop offset="1" stopColor="#fff" /></linearGradient>
          <linearGradient id={`${id}q`} x1="0" y1={apex} x2="0" y2={end + 16} gradientUnits="userSpaceOnUse"><stop offset=".3" style={{ stopColor: 'var(--s0)', stopOpacity: 0 }} /><stop offset=".8" style={{ stopColor: 'var(--s0)', stopOpacity: .45 }} /><stop offset=".94" style={{ stopColor: 'var(--s0)', stopOpacity: .4 }} /><stop offset="1" style={{ stopColor: 'var(--s0)', stopOpacity: 0 }} /></linearGradient>
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect width={W} height={H} fill={`url(#${id}b)`} /></mask>
          <clipPath id={`${id}c`}><path d={arch(cx, w - thick * .56, spring, apex + thick * .7, hor + 1)} /></clipPath>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}s)`} />
        <Stars w={W} h={apex + (hor - apex) * .6} n={Math.round(W / 9)} />
        <rect width={W} height={H} fill={`url(#${id}g)`} />
        {over > 0 && <rect width={W} height={hor} fill={`url(#${id}q)`} />}
        <rect y={hor} width={W} height={Math.max(0, H - hor)} fill={`url(#${id}f)`} />
        {!GEO && <g clipPath={`url(#${id}c)`} mask={over ? `url(#${id}m)` : undefined}><g transform={`translate(${cx} ${hor + 1}) scale(${k})`}><MasjidShape masjid={masjid} /></g></g>}
        {GEO && <>
          <defs>
            <Weave id={`${id}l`} L={L} x={cx} y={hor} fill="#ffffff24" line="var(--screen)" width={1.5 + .7 * (1 - phone)} />
            <Weave id={`${id}z`} L={L * 1.25} x={cx} y={apex} line="var(--edge)" width={1} />
            <linearGradient id={`${id}lf`} x1="0" y1={apex} x2="0" y2={hor} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset={said * .72} stopColor="#fff" stopOpacity="0" /><stop offset={Math.min(.97, said + .06)} stopColor="#fff" stopOpacity=".36" /><stop offset="1" stopColor="#fff" stopOpacity=".5" /></linearGradient>
            <mask id={`${id}lm`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect width={W} height={H} fill={`url(#${id}lf)`} /></mask>
          </defs>
          <g clipPath={`url(#${id}c)`}><rect width={W} height={hor + 1} fill={`url(#${id}l)`} mask={`url(#${id}lm)`} /><Grain id={`${id}n`} w={W} h={hor} /></g>
        </>}
        <path d={`M${cx - w} ${hor}H${cx + w}L${cx + w * 1.75} ${H}H${cx - w * 1.75}Z`} fill={`url(#${id}p)`} />
        {[2, 1, 0].map((i) => {
          const [wide, tall, up, upPhone] = WALLS[i], g = wide + (tall - wide) * phone, a = apex + up + (upPhone - up) * phone, s = spring + (2 - i) * 12 * (1 - phone) + 4, b = hor + [34 + 18 * (1 - phone), 14 + 8 * (1 - phone), 0][i], t = thick * (1 - .22 * i)
          const outer = arch(cx, w * g, i === 2 ? spring : s, a, b), band = outer + arch(cx, w * g - t, i === 2 ? spring : s, a + t * 1.25, b)
          return <g key={i} fillRule="evenodd"><path d={`M-9 -400H${W + 9}V${b}H-9Z${outer}`} fill={`url(#${id}w${i})`} /><path d={band} style={{ fill: `var(--w${Math.min(i + 1, 2)})` }} /><path d={band} fill={`url(#${id}e)`} opacity={.35 + .3 * i} />{GEO && <path d={`M-9 -400H${W + 9}V${b}H-9Z${outer}`} fill={`url(#${id}z)`} opacity=".07" />}{GEO && i === 2 && <StarsOnArch cx={cx} w={w - t / 2} spring={spring} apex={a + t * .62} base={b - t * .3} size={Math.max(12, t * .95)} ink={{ line: 'var(--ink)', gem: 'var(--gem)' }} />}</g>
        })}
      </svg>}
      {header}
      <div ref={verse} className="mx-auto flex flex-col items-center text-center text-white" style={{ paddingTop: m.pad, maxWidth: w * 1.7 || undefined }}>{sky}</div>
      <div ref={ground} className={cn('w-px flex-1', room)} />
      {floor}
    </div>
  )
}

/** DRAFT B: no arches. The words stand in a bordered panel, like the opening page of a mushaf, on a field of stars under the sky. */
function Page({ header, sky, floor, className }: HallProps) {
  const [ref, { w: W, h: H }] = useSize<HTMLDivElement>(), id = useId(), phone = Math.min(1, Math.max(0, (1440 - W) / 1050)), T = 34 - 12 * phone, L = 190 - 70 * phone
  return (
    <div ref={ref} className={cn('relative isolate flex flex-col overflow-hidden bg-(--g)', className)}>
      <div className="relative isolate flex min-h-0 flex-[1_0_auto] flex-col overflow-hidden text-white">
        <div className="absolute inset-0 -z-20" style={{ background: 'linear-gradient(var(--s0), var(--s1) 62%, var(--s2))' }} />
        {W > 0 && <svg width={W} height={H} aria-hidden="true" className="absolute inset-0 -z-10"><defs><Weave id={`${id}w`} L={L} x={W / 2} y={H * .36} line="#fff" width={1.2} fill="#ffffff14" /></defs><rect width={W} height={H} fill={`url(#${id}w)`} opacity=".27" /></svg>}
        {header}
        <div className="grid flex-1 place-items-center px-[max(14px,4vw)] py-3 tall:py-6">
          <div className="relative isolate flex max-w-[min(100%,62rem)] flex-col items-center text-center" style={{ padding: `${T * 1.75}px ${T * 2.1}px` }}><Frame T={T} ink={{ line: '#ffffffb0', gem: 'var(--cue)', ground: 'color-mix(in srgb, var(--s0) 88%, #000)' }} inside="color-mix(in srgb, var(--s0) 86%, transparent)" />{sky}</div>
        </div>
        <Border T={Math.round(T * .72)} ink={{ line: '#ffffffb0', gem: 'var(--cue)', ground: 'color-mix(in srgb, var(--s0) 88%, #000)' }} />
      </div>
      {floor}
    </div>
  )
}

/** A sky with a masjid low on the horizon, behind the top of a page or a window. */
export function Skyline({ masjid, className, size, stars = 90 }: { masjid: Masjid; className?: string; size: string; stars?: number }) {
  if (GEO) return <Field className={className} />
  return (
    <div aria-hidden="true" className={cn('skyline absolute inset-0 -z-10 overflow-hidden', className)}>
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full"><Stars w={1000} h={330} n={stars} /></svg>
      <svg viewBox="-240 -222 480 222" className={cn('absolute bottom-0', size)}><MasjidShape masjid={masjid} /></svg>
    </div>
  )
}

/** DRAFT: the top of a page, with a pattern where the masjid was. */
function Field({ className }: { className?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), b = GEO === 'b', L = b ? 118 : 150, T = 22, low = h < 80
  return (
    <div ref={ref} aria-hidden="true" className={cn('skyline absolute inset-0 -z-10 overflow-hidden', className)} style={b ? { background: 'linear-gradient(100deg, var(--s0), var(--s1))' } : undefined}>
      {w > 0 && <svg width={w} height={h} className="absolute inset-0">
        <defs>
          <Weave id={`${id}w`} L={L} x={w / 2} y={b ? h * .4 : h} line={b ? '#fff' : 'var(--screen)'} width={b ? 1.1 : 1.7} fill={b ? '#ffffff12' : '#ffffff24'} />
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset=".42" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset=".45" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <mask id={`${id}m`}><rect width={w} height={h} fill={`url(#${id}${b ? 's' : 'f'})`} /></mask>
        </defs>
        {!b && <Stars w={w} h={h * .5} n={60} />}
        <rect width={w} height={h} fill={`url(#${id}w)`} mask={`url(#${id}m)`} opacity={b ? .42 : .45} />{!b && <Grain id={`${id}n`} w={w} h={h} />}
      </svg>}
      {b && !low && <div className="absolute inset-x-0 bottom-0"><Border T={T} ink={{ line: '#ffffffb0', gem: 'var(--cue)', ground: 'color-mix(in srgb, var(--s0) 88%, #000)' }} /></div>}
    </div>
  )
}

/** How deep the pointed part of a doorway is. */
export const rise = (w: number, h: number) => Math.min(197, w * .44, h * .38)
/** The sky of one rakaat, seen through a doorway. It fills its parent. */
export function Doorway({ seed, className }: { seed: number; className?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), spring = rise(w, h)
  return (
    <div ref={ref} aria-hidden="true" className={cn('absolute inset-0 -z-10', className)}>
      {w > 0 && <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block">
        <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .5, .88, 1]} /></linearGradient><clipPath id={`${id}c`}><path d={arch(w / 2, w / 2 - 7, spring, 8, h)} /></clipPath></defs>
        <path d={arch(w / 2, w / 2, spring, 0, h)} style={{ fill: 'var(--edge)' }} opacity=".75" />
        <g clipPath={`url(#${id}c)`}><rect width={w} height={h} fill={`url(#${id}s)`} /><Stars w={w} h={h * .45} n={18} seed={97 + seed * 13} /></g>
      </svg>}
    </div>
  )
}

/** The position to take now, standing in its own small doorway. */
export function Spot({ pose }: { pose: Pose }) {
  const id = useId()
  if (GEO) {
    const b = GEO === 'b', edge = b ? 'M1 1H109V189H1Z' : arch(55, 54, 78, 2, 190)
    return (
      <svg viewBox="0 0 110 190" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .45, .85, 1]} /></linearGradient><Weave id={`${id}w`} L={GEO === 'b' ? 52 : 96} x={55} y={60} line="#fff" width={.7} /><clipPath id={`${id}c`}><path d={edge} /></clipPath></defs>
        <g clipPath={`url(#${id}c)`}><rect width="110" height="190" fill={`url(#${id})`} /><rect width="110" height="190" fill={`url(#${id}w)`} opacity={GEO === 'b' ? .3 : .16} /></g>
        <path d={edge} fill="none" style={{ stroke: 'var(--cue)' }} strokeWidth="1.6" />{b && <path d="M6 6H104V184H6Z" fill="none" stroke="#fff" strokeOpacity=".5" />}
        <g transform="translate(7.7 84) scale(.86)"><Body pose={pose} edge="var(--s1)" /></g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 110 190" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .45, .85, 1]} /></linearGradient></defs>
      <path d={arch(55, 54, 78, 2, 190)} fill={`url(#${id})`} style={{ stroke: 'var(--pg-edge)' }} />
      <g transform="translate(7.7 84) scale(.86)"><Body pose={pose} edge="var(--s1)" /></g>
    </svg>
  )
}

/** Where the floor begins in a doorway to a solat, with room below it for the name. */
export const horizon = (h: number) => Math.min(h * .68, h - 3.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))
const SUN: Record<string, [number, number]> = { zohor: [.5, .24], asar: [.72, .28], maghrib: [.5, .57] }
/** A doorway to one solat, with the sun or the moon where it stands at that time. Draws the sky named by data-sky on its button. */
export function SolatDoor({ id: solat }: { id: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), a = GEO === 'b' ? `M3 3H${w - 3}V${h - 3}H3Z` : arch(w / 2, w / 2 - 2.5, Math.min(h * .44, w * .9), 3, h - 2), sun = SUN[solat], low = horizon(h), k = Math.min(w, h * .85)
  return (
    <div ref={ref} data-g={GEO === 'b' ? 'b' : 'a'} aria-hidden="true" className="absolute inset-0 -z-10 data-[g=a]:rounded-t-[45%] group-hover:brightness-115 group-focus-visible:ring-[3px] group-focus-visible:ring-ring">
      {w > 0 && <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block size-full">
        <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .4, .72, .8]} /></linearGradient><clipPath id={`${id}c`}><path d={a} /></clipPath></defs>
        <g clipPath={`url(#${id}c)`}>
          <rect width={w} height={h} fill={`url(#${id}s)`} /><Stars w={w} h={h * .5} n={Math.round(w / 8)} seed={solat.length * 31 + 232} />
          {GEO && <><defs><Weave id={`${id}w`} L={GEO === 'b' ? 62 : 120} x={w / 2} y={low * .5} line="#fff" width={.9} /></defs><rect width={w} height={low} fill={`url(#${id}w)`} opacity={GEO === 'b' ? .28 : .13} /></>}{solat === 'isyak' && <path d={`M${w * .53} ${h * .14}a${w * .085} ${w * .085} 0 1 0 ${w * .05} ${w * .115}a${w * .075} ${w * .075} 0 0 1 ${-w * .05} ${-w * .115}`} fill="#fff" />}
          {sun && <g fill={solat === 'zohor' ? '#fff' : solat === 'asar' ? '#fff0c4' : '#ffe3a6'}><circle cx={w * sun[0]} cy={h * sun[1]} r={k * .15} opacity=".25" /><circle cx={w * sun[0]} cy={h * sun[1]} r={k * .085} /></g>}
          <rect y={low} width={w} height={h - low} fill="#0c1226" /><path d={`M${w * .3} ${low}H${w * .7}L${w} ${h}H0Z`} opacity=".12" style={{ fill: '#a9b8e0' }} />
        </g>
        <path d={a} fill="none" style={{ stroke: 'var(--door, var(--line))', strokeWidth: 'var(--door-w, 2)' }} />{GEO === 'b' && w > 0 && <path d={`M9 9H${w - 9}V${h - 9}H9Z`} fill="none" stroke="#fff" strokeOpacity=".45" />}
      </svg>}
    </div>
  )
}
