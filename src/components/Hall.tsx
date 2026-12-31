import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Body } from '@/components/Figure'
import { cn } from '@/lib/utils'
import type { Pose } from '@/lib/solat'
import { Corners, drop, Frame, Grain, opening, Run } from '@/components/Ornament'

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

const Sky = ({ at = [0, .5, .84, 1] }: { at?: number[] }) => <>{at.map((o, i) => <stop key={i} offset={o} style={{ stopColor: `var(--s${i})` }} />)}</>

/** The top of a page: a wall with a bordered panel, and a scalloped opening in it that shows the sky. `sky` is written in the opening, on the home page in the middle of the room there is below the scallops, and `floor` below the panel.
    The opening is drawn around the words, whatever their language, length and size. */
export function Hall({ header, sky, floor, className, room }: { header?: ReactNode; sky: ReactNode; floor?: ReactNode; className?: string; room: string }) {
  const [ref, { w: W, h: H }] = useSize<HTMLDivElement>(), verse = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), id = useId()
  const [m, setM] = useState({ top: 0, pad: 0, end: 0, hor: 0 })
  const T = Math.round(Math.max(10, Math.min(W * .046, H * .052, 38))), side = header ? Math.max(12, W * .04) : Math.max(8, T * .4), gap = Math.max(3, T * .16)
  const x = side + T + gap, w = Math.max(1, W / 2 - x - 2), phone = Math.min(1, Math.max(0, (1440 - W) / 1050)), lobe = Math.max(26, Math.min(w * (.2 + .12 * phone), H * .17, 118))
  const y0 = m.top + (header ? Math.max(8, T * .5) : side), top = y0 + T + gap, apex = top + T * .35, rise = Math.min(w * (.3 + .34 * phone), H * .26)
  useLayoutEffect(() => {
    const v = verse.current!, g = ground.current!
    const read = () => {
      if (!v.offsetWidth) return
      let pad = apex - v.offsetTop + 12
      for (const el of v.children as HTMLCollectionOf<HTMLElement>) {
        if (!el.offsetWidth) continue // left out on a small screen
        const r = document.createRange(); r.selectNodeContents(el)
        const b = [...r.getClientRects()].map((q) => (el.closest('[data-rot="90"], [data-rot="270"]') ? q.height : q.width)) // the solat screen may be turned
        const half = Math.min(el.offsetWidth, Math.max(0, ...b)) / 2 + w * .04 + 6
        pad = Math.max(pad, apex + drop(half, w, rise, lobe) + 2 - v.offsetTop - (el.offsetTop - (v.firstElementChild as HTMLElement).offsetTop))
      }
      const now = { top: v.offsetTop, pad: Math.round(pad), end: v.offsetTop + v.offsetHeight, hor: g.offsetTop + g.offsetHeight }
      setM((o) => (o.top === now.top && Math.abs(o.pad - now.pad) < 2 && o.end === now.end && o.hor === now.hor ? o : now))
    }
    read()
    const ro = new ResizeObserver(read); ro.observe(v); ro.observe(g); for (const el of v.children) ro.observe(el)
    return () => ro.disconnect()
  }, [W, H, apex, w, rise, lobe, sky])
  const { hor, end } = m, cx = W / 2, low = hor - T - gap, hole = opening(cx, w, apex, rise, low, lobe), said = Math.min(.9, Math.max(.5, (end - apex) / (low - apex || 1)))
  return (
    <div ref={ref} className={cn('relative isolate flex flex-col overflow-hidden', className)}>
      {hor > 0 && <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="absolute inset-0 -z-10">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1={apex} x2="0" y2={low} gradientUnits="userSpaceOnUse"><Sky at={[0, said * .8, said + (1 - said) * .62, 1.12]} /></linearGradient>
          <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${cx} ${low}) scale(${w * 1.05} ${Math.max(1, Math.min(w * .47, (low - end + 14) * 1.35))})`}><stop offset="0" style={{ stopColor: 'var(--s3)', stopOpacity: 'calc(var(--glow) * 2)' }} /><stop offset=".35" style={{ stopColor: 'var(--s3)', stopOpacity: 'var(--glow)' }} /><stop offset="1" style={{ stopColor: 'var(--s3)', stopOpacity: 0 }} /></radialGradient>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--w0)' }} /><stop offset="1" style={{ stopColor: 'var(--g)' }} /></linearGradient>
          <clipPath id={`${id}c`}><path d={hole} /></clipPath>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}w)`} />
        <g clipPath={`url(#${id}c)`}>
          <rect width={W} height={H} fill={`url(#${id}s)`} /><Stars w={W} h={apex + (low - apex) * .6} n={Math.round(W / 9)} /><rect width={W} height={H} fill={`url(#${id}g)`} /><Grain id={`${id}n`} w={W} h={hor} />
        </g>
        <Corners x={side + T} y={y0 + T} w={W - 2 * (side + T)} h={hor - y0 - 2 * T} hole={hole} line={Math.max(1.4, T * .08)} />
        <Frame x={side} y={y0} w={W - 2 * side} h={hor - y0} T={T} />
      </svg>}
      {header}
      <div ref={verse} className={cn('mx-auto flex flex-col items-center text-center text-white', header && 'flex-[.5_0_auto] justify-end')} style={{ paddingTop: m.pad, maxWidth: w * 1.74 || undefined }}>{sky}</div>
      <div ref={ground} className={cn('w-px', header ? 'flex-[.5_1_0%]' : 'flex-1', room)} style={{ paddingTop: T + gap }} />
      {floor}
    </div>
  )
}

/** The top of a page or a window: the sky, with the border along its lower edge. */
export function Skyline({ className, slim }: { className?: string; /** no taller than a page's name: the border is a fortieth of the width, 16 to 26 px, and the header leaves that room */ slim?: boolean }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), T = slim ? Math.round(Math.max(16, Math.min(26, w * .025))) : Math.round(Math.min(26, h * .17))
  return (
    <div ref={ref} aria-hidden="true" className={cn('skyline absolute inset-0 -z-10 overflow-hidden', className)}>
      {w > 0 && <svg width={w} height={h} className="block">
        <Stars w={w} h={h * .5} n={60} /><Grain id={`${id}n`} w={w} h={h} />
        {h > 70 && <g className="max-tall:hidden" transform={`translate(0 ${h - T})`}><rect width={w} height={T} style={{ fill: 'var(--border-bg)' }} /><g opacity=".8"><Run T={T} len={w} /></g><path d={`M0 .5H${w}M0 ${T - .5}H${w}`} style={{ stroke: 'var(--orn)' }} /></g>}
      </svg>}
    </div>
  )
}

const NICHE = opening(55, 48, 14, 34, 184, 25)
/** The position to take now, standing in its own small opening. */
export function Spot({ pose }: { pose: Pose }) {
  const id = useId()
  return (
    <svg viewBox="0 0 110 190" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .45, .85, 1]} /></linearGradient></defs>
      <path d={NICHE} fill={`url(#${id})`} />
      <Corners x={4} y={4} w={102} h={182} hole={NICHE} line={.9} />
      <path d="M1 1H109V189H1ZM4 4H106V186H4Z" fill="none" style={{ stroke: 'var(--orn)' }} strokeWidth=".9" />
      <g transform="translate(7.7 82) scale(.86)"><Body pose={pose} edge="var(--s1)" /></g>
    </svg>
  )
}

/** Where the floor begins in a doorway to a solat, with room below it for the name. */
export const horizon = (h: number) => Math.min(h * .68, h - 3.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))
const SUN: Record<string, [number, number]> = { zohor: [.5, .24], asar: [.72, .28], maghrib: [.5, .57] }
/** A doorway to one solat, with the sun or the moon where it stands at that time. Draws the sky named by data-sky on its button. */
export function SolatDoor({ id: solat, clear = 0 }: { id: string; /** height at the foot that the sun stays above, for a tag there */ clear?: number }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), id = useId(), lobe = Math.max(16, Math.min(w * .17, h * .15)), hole = opening(w / 2, Math.max(1, w / 2 - 7), 8 + lobe * .12, Math.min(h * .2, w * .22), h - 7, lobe), sun = SUN[solat], low = horizon(h), k = Math.min(w, h * .85), sunY = sun && Math.min(h * sun[1], h - clear - k * .15)
  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 -z-10 rounded-md group-hover:brightness-115 group-focus-visible:ring-[3px] group-focus-visible:ring-ring">
      {w > 0 && <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block size-full">
        <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><Sky at={[0, .4, .72, .8]} /></linearGradient><clipPath id={`${id}c`}><path d={hole} /></clipPath></defs>
        <g clipPath={`url(#${id}c)`}>
          <rect width={w} height={h} fill={`url(#${id}s)`} /><Stars w={w} h={h * .5} n={Math.round(w / 8)} seed={solat.length * 31 + 232} />
          {solat === 'isyak' && <path d={`M${w * .53} ${h * .14}a${w * .085} ${w * .085} 0 1 0 ${w * .05} ${w * .115}a${w * .075} ${w * .075} 0 0 1 ${-w * .05} ${-w * .115}`} fill="#fff" />}
          {sun && <g fill={solat === 'zohor' ? '#fff' : solat === 'asar' ? '#fff0c4' : '#ffe3a6'}><circle cx={w * sun[0]} cy={sunY} r={k * .15} opacity=".25" /><circle cx={w * sun[0]} cy={sunY} r={k * .085} /></g>}
          <rect y={low} width={w} height={h - low} fill="#0c1226" />
        </g>
        <Corners x={4} y={4} w={w - 8} h={h - 8} hole={hole} line={1} /><rect x={2} y={2} width={Math.max(0, w - 4)} height={h - 4} rx={3} fill="none" style={{ stroke: 'var(--door, var(--orn))', strokeWidth: 'var(--door-w, 1.5)' }} />
      </svg>}
    </div>
  )
}
