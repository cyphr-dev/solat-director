import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSize } from '@/components/Hall'
import { OPEN } from '@/lib/back'
import { turnOf, upright } from '@/lib/upright'
import { useComesIn } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { T } from '@/lib/i18n'

/* Nothing in the app scrolls. What doesn't fit goes on another page, and these buttons turn the pages. */

export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize)
/** Where the last page of one part leads: 1 to the next part, -1 to the one before, when there is one. */
export type Past = Partial<Record<1 | -1, { name: string; go: () => void }>>
interface Shared { t: T; /** where the page buttons go, when not under the page */ slot?: HTMLElement | null; past?: Past; /** open at the last page */ last?: boolean; className?: string }

/** Back, the page number and Next. */
export function PageButtons({ page, count, turn, past, t }: { page: number; count: number; turn: (d: 1 | -1) => void; past?: Past; t: T }) {
  const Arrow = { [-1]: ChevronLeftIcon, 1: ChevronRightIcon }
  const step = (d: 1 | -1, id: string) => {
    const end = d < 0 ? page === 0 : page >= count - 1, to = end ? past?.[d]?.name : undefined, name = t(d < 0 ? 'back' : 'next'), I = Arrow[d]
    return (
      <Button data-turn={id} data-more={!end || undefined} variant="outline" size="icon-lg" className={cn(to && 'wide:w-auto wide:px-3.5')} aria-label={to ? `${name}: ${to}` : name} title={to ?? name} disabled={end && !to} onClick={() => turn(d)}>
        {to && d > 0 && <span className="max-wide:hidden">{to}</span>}<I aria-hidden="true" className="rtl:-scale-x-100" />{to && d < 0 && <span className="max-wide:hidden">{to}</span>}
      </Button>
    )
  }
  return (
    <div className="flex items-center gap-1.5">
      {step(-1, 'back')}
      <span role="status" className={cn('min-w-14 text-center whitespace-nowrap tabular-nums', count === 1 && 'min-w-2')}>{count > 1 && <span aria-hidden="true" dir="ltr">{page + 1} / {count}</span>}<span className="sr-only">{t('page', { a: page + 1, b: count })}</span></span>
      {step(1, 'next')}
    </div>
  )
}

/** Page Up, Page Down and a swipe turn the pages too. */
export function useTurning(box: RefObject<HTMLElement | null>, turn: (d: 1 | -1) => void) {
  const now = useRef(turn); now.current = turn
  useEffect(() => {
    const el = box.current!
    let x = 0, y = 0
    const key = (e: KeyboardEvent) => {
      const d = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : 0, open = [...document.querySelectorAll(OPEN)].at(-1)
      if (!d || document.querySelector('[role=listbox]') || (open && !open.contains(el))) return
      e.preventDefault(); now.current(d)
    }
    const down = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY }
    const up = (e: TouchEvent) => {
      const a = e.changedTouches[0].clientX - x, b = e.changedTouches[0].clientY - y, rot = turnOf(el), [dx, dy] = rot === '90' ? [b, -a] : rot === '270' ? [-b, a] : [a, b]
      if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || (e.target as Element).closest('[data-slot=slider], input')) return
      now.current((dx < 0) === (document.documentElement.dir !== 'rtl') ? 1 : -1)
    }
    addEventListener('keydown', key); el.addEventListener('touchstart', down, { passive: true }); el.addEventListener('touchend', up)
    return () => { removeEventListener('keydown', key); el.removeEventListener('touchstart', down); el.removeEventListener('touchend', up) }
  }, [box])
}

const Foot = ({ buttons, slot, ref }: { buttons: ReactNode; slot?: HTMLElement | null; ref?: RefObject<HTMLDivElement | null> }) => slot ? createPortal(buttons, slot) : <div ref={ref} data-foot className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3">{buttons}</div>

/** Things of one size, as many to a page as fit. */
export function Tiles<X>({ items, minW, minH, maxCols = 9, fill, shape, side, gap = .75, at = 0, reset, empty, render, t, slot, past, last, className }: Shared & {
  items: X[]; /** the smallest size of one, in rem */ minW: number; minH: number; maxCols?: number
  /** each one grows to share the page */ fill?: boolean; gap?: number
  /** the best height of one for its width, and the most: the page has as many columns as bring them closest to it, and the height left over goes between them */ shape?: [best: number, most: number]
  /** the page buttons stand at either side, where there is no height for a row of them */ side?: boolean
  /** the one to open at, and what sends the reader back to the first page when it changes */ at?: number; reset?: string; /** what to show when there are none */ empty?: ReactNode
  render: (x: X, i: number, size: { w: number; h: number }) => ReactNode
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), [first, setFirst] = useState(last ? items.length - 1 : at)
  const was = useRef(reset)
  useEffect(() => { if (was.current !== reset) { was.current = reset; setFirst(0) } }, [reset])
  const u = rem(), g = gap * u, n = items.length, footer = useRef<HTMLDivElement>(null), [foot, setFoot] = useState(56)
  useLayoutEffect(() => { if (slot) setFoot(0); else if (footer.current) setFoot(footer.current.offsetHeight) })
  const most = Math.max(1, Math.min(maxCols, Math.floor((w + g) / (minW * u + g))))
  const down = (space: number) => Math.max(1, Math.floor((space + g) / (minH * u + g)))
  const lay = (across: number) => {
    const paged = !!past || n > across * down(h), beside = paged && side && h - foot < minH * u, room = paged && !beside ? h - foot : h, per = across * down(room)
    const count = Math.max(1, Math.ceil(n / per)), rows = count > 1 ? down(room) : Math.ceil(n / across) || 1, cols = count > 1 ? across : Math.min(across, Math.ceil(n / rows)) || 1
    const cell = { w: ((beside ? w - 96 : w) - g * (cols - 1)) / cols, h: fill ? (room - g * (rows - 1)) / rows : minH * u }
    return { paged, beside, per, count, cols, cell, off: shape ? Math.abs(Math.log(cell.h / cell.w / shape[0])) : 0 }
  }
  // the fewest pages first, then the best shape
  const { paged, beside, per, count, cols, cell } = shape && h > 0 ? Array.from({ length: most }, (_, i) => lay(i + 1)).reduce((a, b) => (b.count < a.count || (b.count === a.count && b.off <= a.off) ? b : a)) : lay(most)
  if (shape) cell.h = Math.max(minH * u, Math.min(cell.h, cell.w * shape[1]))
  const page = Math.min(count - 1, Math.floor(Math.max(0, first) / per))
  const turn = useCallback((d: 1 | -1) => { const to = page + d; if (to >= 0 && to < count) setFirst(to * per); else past?.[d]?.go() }, [page, count, per, past])
  useTurning(ref, turn)
  const grid = useRef<HTMLDivElement>(null); useComesIn(grid, page)
  return (
    <div ref={ref} className={cn('relative flex min-h-0 min-w-0 flex-1 flex-col', className)}>
      {!n && empty ? empty : <div ref={grid} className={cn('grid min-h-0 flex-1', shape ? 'content-evenly' : 'content-start', beside && 'mx-12')} style={{ gap: g, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: cell.h }}>
        {h > 0 && items.slice(page * per, (page + 1) * per).map((x, i) => render(x, page * per + i, cell))}
      </div>}
      {beside && ([-1, 1] as const).map((d) => <Button key={d} variant="ghost" size="icon" className={cn('absolute top-1/2 -translate-y-1/2', d < 0 ? 'start-0' : 'end-0')} aria-label={`${t(d < 0 ? 'back' : 'next')}, ${t('page', { a: page + 1, b: count })}`} disabled={d < 0 ? !page : page === count - 1} onClick={() => turn(d)}>{d < 0 ? <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" /> : <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />}</Button>)}
      {paged && !beside && <Foot ref={footer} slot={slot} buttons={(count > 1 || past) && <PageButtons page={page} count={count} turn={turn} past={past} t={t} />} />}
    </div>
  )
}

/** Text and settings of any length, set in columns like a book. A page is as many columns as fit side by side. */
export function Flow({ minW, maxCols = 3, gap = 1.25, children, t, slot, past, last, className }: Shared & { minW: number; maxCols?: number; gap?: number; children: ReactNode }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>(), view = useRef<HTMLDivElement>(null), text = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(last ? 999 : 0), [{ count, used }, setMade] = useState({ count: 1, used: 1 })
  const u = rem(), g = Math.round(gap * u), cols = Math.max(1, Math.min(maxCols, Math.floor((w + g) / (minW * u + g)))), step = w + g
  const p = Math.min(page, count - 1)
  const measure = useCallback(() => {
    const el = text.current!, rot = turnOf(el), from = upright(el.getBoundingClientRect(), rot), one = step / cols
    if (!w) return
    const far = Math.max(1, ...[...el.querySelectorAll('*')].flatMap((x) => [...x.getClientRects()].map((r) => upright(r, rot)).filter((r) => r.width > 1).map((r) => (document.documentElement.dir === 'rtl' ? from.right - r.left : r.right - from.left))))
    const used = Math.max(1, Math.ceil((far - 2) / one)), count = Math.ceil(used / cols)
    setMade((o) => (o.used === used && o.count === count ? o : { used, count }))
  }, [w, step, cols])
  useLayoutEffect(measure) // after every change
  useEffect(() => { let on = true; document.fonts.ready.then(() => on && measure()); return () => { on = false } }, [measure])
  const place = useCallback(() => { const v = view.current; if (v) { v.scrollTop = 0; v.scrollLeft = p * step * (document.documentElement.dir === 'rtl' ? -1 : 1) } }, [p, step])
  useLayoutEffect(place)
  const turn = useCallback((d: 1 | -1) => { const to = p + d; if (to >= 0 && to < count) setPage(to); else past?.[d]?.go() }, [p, count, past])
  useTurning(ref, turn); useComesIn(text, p)
  // Something on another page got the focus, from the Tab key or a screen reader: turn to its page.
  const focused = (e: React.FocusEvent) => {
    const rot = turnOf(text.current), a = upright(text.current!.getBoundingClientRect(), rot), b = upright(e.target.getBoundingClientRect(), rot)
    setPage(Math.max(0, Math.floor(((document.documentElement.dir === 'rtl' ? a.right - b.right : b.left - a.left) + 2) / step)))
  }
  const shift = count === 1 && used < cols ? ((cols - used) * step) / cols / 2 : 0
  const style: CSSProperties = { width: w || undefined, columnCount: cols, columnGap: g, columnFill: 'auto', position: 'relative', insetInlineStart: shift }
  return (
    <div ref={ref} className={cn('flex min-h-0 min-w-0 flex-1 flex-col', className)}>
      <div ref={view} onScroll={place} className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={text} data-flow className="h-full wrap-anywhere" style={style} onFocus={focused}>{children}</div>
        <i aria-hidden="true" className="absolute top-0 h-px w-px" style={{ insetInlineStart: count * step - g - 1 }} />
      </div>
      {(h > 0) && <Foot slot={slot} buttons={(count > 1 || past) ? <PageButtons page={p} count={count} turn={turn} past={past} t={t} />   : !slot && <span className="h-[clamp(44px,2.75rem,56px)]" />} />}
    </div>
  )
}
