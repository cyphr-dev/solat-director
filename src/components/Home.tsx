import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AppMenu } from '@/components/AppMenu'
import { Hall, useSize } from '@/components/Hall'
import { PageButtons } from '@/components/Pages'
import { NowSolat, TimesList, useTimes } from '@/components/SolatTimes'
import { hadithIn } from '@/lib/hadith'
import { OPEN } from '@/lib/back'
import { cn } from '@/lib/utils'
import type { SetSettings, Settings } from '@/lib/settings'
import { isRtl, menuLang, type T } from '@/lib/i18n'

/** When no hadith fits on one page with the solat times, it goes on a page after them. These are tried in this order: its size, and whether the meaning gets a page of its own. The last three also give the lattice less room. */
const APART: [size: number, halves: boolean][] = [[1, false], [.85, false], [1, true], [.85, true], [.7, true], [.7, true], [.6, true], [.5, true]]
/** Font sizes of the Arabic and the meaning, by the length of the Arabic, and how much faster the Arabic shrinks: short ones begin much larger than they need to be read. */
const sizes = (n: number): [string, string, number] => (n < 45 ? ['clamp(2.9rem, 6.4vw, 5.75rem)', 'clamp(1.3rem, 2.1vw, 1.9rem)', 2] : n < 130 ? ['clamp(1.8rem, 3.75vw, 3.4rem)', 'clamp(1.1rem, 1.7vw, 1.5rem)', 1.75] : ['clamp(1.25rem, 2.2vw, 2rem)', 'clamp(1rem, 1.35vw, 1.2rem)', 1])
/** pick: the hadith's place in the list. step: how far one page has been tried, first as small as can be read, then full size, then between. end: going up again from the shortest. apart: the place in APART, or -1 on one page. part: the page being measured. */
type Fit = { key: string; pick: number; size: number; least: number; step: number; apart: number; part: number; end: boolean; three: boolean; done: boolean }
/** Fits found before, so coming back to this page shows it at once. */
const found = new Map<string, Fit>()
let shown: { of: string; pick: number } | undefined // the hadith on show, which stays through a turn of the phone if it still fits

export function Home({ s, set, t, onStart, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onStart: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [box, { w, h }] = useSize<HTMLElement>(), times = useTimes(s, set), lang = menuLang(s.lang)
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const { said, list } = useMemo(() => hadithIn(s.lang), [s.lang]), of = `${s.lang} ${day}`

  // Shown once the fonts and the place are in, so that the hadith isn't chosen twice. Neither is waited for long.
  const [page, setPage] = useState(0), [fonts, setFonts] = useState(false), [late, setLate] = useState(false), ready = late || fonts && !!times.got
  useEffect(() => { document.fonts.ready.then(() => setFonts(true)); const id = setTimeout(() => setLate(true), 1200); return () => clearTimeout(id) }, [])
  const key = [w, h, s.scale, of, !!times.got, unfinished?.name, unfinished?.r].join('|')
  const start = (): Fit => found.get(key) ?? { key, pick: shown?.of === of ? shown.pick : day % list.length, size: 0, least: 0, step: 0, apart: -1, part: 0, end: false, three: false, done: false }
  const [fit, setFit] = useState(start), { ar, src, text } = list[Math.min(fit.pick, list.length - 1)], [arSize, textSize, faster] = sizes(ar.length)
  const split = fit.apart >= 0, [size, halves] = split ? APART[fit.apart] : [fit.size || 1, false]
  const first = split && times.got ? (fit.three ? 2 : 1) : 0, words = halves ? 2 : 1, pages = first + words // the solat pages, then the hadith
  const at = fit.done ? Math.min(page, pages - 1) : fit.part < words ? first + fit.part : 0
  const tries = useRef(0), meaning = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    if (fit.key !== key) { setFit(start()); setPage(0); return }
    if (!w || !ready || (fit.done && at < first && fit.three)) return
    if (!split && !fit.step && !fit.size) { // the smallest size: 13 px for the meaning
      const least = Math.min(1, Math.max(.72, 13 * size / parseFloat(getComputedStyle(meaning.current!).fontSize)))
      setFit({ ...fit, size: least, least }); return
    }
    const next = (x: Partial<Fit>) => { const f = { ...fit, ...x }; if (f.done) { found.set(key, f); shown = { of, pick: f.pick } } setFit(f) }
    const look = () => {
      const hall = box.current!.firstElementChild!, over = hall.scrollHeight > hall.clientHeight + 1
      if (split) {
        if (at < first) { if (over || !fit.done) next({ three: over, done: true }) } // the solat now and the times each get a page
        else if (over && fit.apart < APART.length - 1) next({ apart: fit.apart + 1, part: 0, three: false, done: false })
        else if (fit.done) return
        else next(fit.part < words - 1 || times.got ? { part: fit.part + 1 } : { done: true }) // every page is measured before any is shown, so that their number stays the same
      } else if (over && (fit.done || fit.step === 0)) { // too long: the day's pick out of the shorter ones
        if (fit.size > fit.least) next({ size: fit.least, step: 3, done: false })
        else if (fit.pick && !fit.end) next({ pick: day % fit.pick, size: 0, step: 0, done: false })
        else if (fit.pick < Math.min(5, list.length) - 1) next({ pick: fit.pick + 1, end: true, size: 0, step: 0, done: false }) // the shortest may still take more lines than the next few
        else next({ pick: day % Math.min(5, list.length), apart: 0, part: 0, done: false })
      } else if (fit.done) return
      else if (fit.step === 0 && fit.least < 1) next({ size: 1, step: 1 })
      else if (over && fit.step === 1) next({ size: (1 + fit.least) / 2, step: 2 })
      else next(over ? { size: fit.least, done: true } : { done: true })
    }
    let last = -1, same = 0
    const settle = () => { // the arch settles around the words over a few frames
      const { scrollHeight, clientHeight } = box.current!.firstElementChild!, now = scrollHeight - clientHeight
      same = now === last ? same + 1 : 0; last = now
      if (same < 3) tries.current = requestAnimationFrame(settle); else look()
    }
    const watch = () => { cancelAnimationFrame(tries.current); last = -1; tries.current = requestAnimationFrame(settle) }
    watch()
    const grown = new ResizeObserver(watch) // in case it grows later, as when a font comes in
    if (fit.done) for (const x of [box.current!.firstElementChild!, ...box.current!.firstElementChild!.children]) grown.observe(x)
    return () => { grown.disconnect(); cancelAnimationFrame(tries.current) }
  }, [fit, key, w, ready, box, at]) // eslint-disable-line

  const low = w < 600 && h < 700, second = at > first // low: a phone with little height left by its browser
  const verse = useMemo(() => <>
    {!(halves && second) && <p lang="ar" dir="rtl" className="on-sky font-[Amiri] leading-[1.7] text-balance" style={{ fontSize: `calc(${arSize} * ${size ** faster})` }}>{ar}</p>}
    {!(halves && !second) && <p ref={meaning} lang={said} dir={isRtl(said) ? 'rtl' : 'ltr'} className="on-sky mt-1.5 font-title leading-snug text-balance" style={{ fontSize: `calc(${textSize} * ${size})` }}>{text}</p>}
    <p className="on-sky mt-1.5 text-balance" style={{ fontSize: `${.875 * Math.max(.86, size)}rem` }}>{src} · <bdi>HadeethEnc.com</bdi></p>
  </>, [ar, src, text, said, size, halves, second, arSize, textSize, faster])
  const turn = (d: 1 | -1) => setPage((p) => Math.min(pages - 1, Math.max(0, p + d)))
  const flip = useRef(turn); flip.current = turn
  useEffect(() => {
    if (!split) return
    const key = (e: KeyboardEvent) => { if (document.querySelector(OPEN)) return; if (e.key === 'PageDown') flip.current(1); if (e.key === 'PageUp') flip.current(-1) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [split])
  return (
    <main ref={box} className={cn('flex h-dvh flex-col overflow-hidden', !(fit.done && fit.key === key) && 'invisible')}>
      <Hall className={cn('casts z-10 min-h-0 flex-1', fit.done && fit.apart === APART.length - 1 && 'overflow-y-auto')} room={low || split && at < first || fit.apart >= APART.length - 3 ? 'min-h-4' : 'min-h-[clamp(.5rem,5dvh,5rem)]'}
        header={<header className="flex items-center justify-between gap-2.5 px-[max(12px,4vw)] wide:gap-4 pt-2 tall:pt-5">
          <div className="min-w-min flex-1 leading-tight"><h1 tabIndex={-1} dir="ltr" className="text-xl font-bold rtl:text-right wide:text-2xl">Solat Director</h1><p className={cn('text-sm max-tall:hidden', low && 'hidden')}>{s.place?.name}</p></div>
          <div className="flex min-w-0 items-center gap-2 wide:gap-3">
            <Button id="start" size="lg" className="min-h-[clamp(44px,2.75rem,56px)] min-w-0 shrink px-3 text-base wide:px-8 wide:text-lg" onClick={onStart}>{t('start')}</Button>
            <AppMenu s={s} set={set} t={t} />
          </div>
        </header>}
        sky={at >= first ? verse : at === 0 ? <NowSolat s={s} t={t} lang={lang} times={times} tall stack={h > w} /> : <h2 className="on-sky text-lg font-bold">{t('solatTimes')}</h2>}
        floor={<div className="mx-auto grid w-full max-w-[calc(1240px+8vw)] flex-[1_0_auto] content-evenly justify-items-center gap-2 px-[max(12px,4vw)] pt-1 pb-2 text-center tall:gap-4 tall:pt-[min(1rem,1.6dvh)] tall:pb-[min(1.5rem,2dvh)] wide:tall:min-h-[17dvh]">
          {!split && times.got && <NowSolat s={s} t={t} lang={lang} times={times} stack={h > w} />}
          {(pages > 1 || unfinished) && <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {pages > 1 && <PageButtons page={at} count={pages} turn={turn} t={t} />}
            {unfinished && <Button id="resume" variant="secondary" size={split ? 'default' : 'lg'} onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          </div>}
        </div>} />
      {/* the hall lies on top of this strip and casts its shadow on it */}
      {times.got && (!split || at === first - 1) && <div id="times" className={cn('shrink-0 bg-(--strip) pt-2 pb-2 text-(--strip-ink) wide:pb-3 tall:wide:pt-7 tall:wide:pb-8', low && 'py-1 [&_li]:pt-1 [&_li]:pb-2.5')}><TimesList s={s} t={t} lang={lang} times={times} /></div>}
    </main>
  )
}
