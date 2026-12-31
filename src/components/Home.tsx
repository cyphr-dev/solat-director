import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AppMenu } from '@/components/AppMenu'
import { Hall, useSize } from '@/components/Hall'
import { PageButtons } from '@/components/Pages'
import { NowSolat, TimesList, useTimes } from '@/components/SolatTimes'
import { hadithOf } from '@/lib/hadith'
import { OPEN } from '@/lib/back'
import { cn } from '@/lib/utils'
import type { SetSettings, Settings } from '@/lib/settings'
import { isRtl, menuLang, type T } from '@/lib/i18n'

/** Ways to fit the display, tried in this order: the size of the hadith, whether the solat times go on a page of their own, and whether the meaning does too. The last three also give the lattice less room. */
const FITS: [size: number, split: boolean, halves?: boolean][] = [[1, false], [.85, false], [.72, false], [1, true], [.85, true], [1, true, true], [.85, true, true], [.7, true, true], [.7, true, true], [.6, true, true], [.5, true, true]]

export function Home({ s, set, t, onStart, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onStart: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [box, { w, h }] = useSize<HTMLElement>(), times = useTimes(s, set), lang = menuLang(s.lang)
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const { ar, src, text, said } = hadithOf(s.lang, day)

  const [page, setPage] = useState(0), [fonts, setFonts] = useState(false), key = [w, h, s.scale, s.lang, day, !!times.got, !!unfinished, fonts].join()
  const [fit, setFit] = useState({ key, n: 0, done: false, part: 0, three: false }), [size, split, halves] = FITS[fit.n]
  const words = halves ? 2 : 1, pages = !split || !times.got ? words : words + (fit.three ? 2 : 1), at = fit.done ? Math.min(page, pages - 1) : fit.part
  useEffect(() => { document.fonts.ready.then(() => setFonts(true)) }, [])
  const tries = useRef(0)
  useLayoutEffect(() => {
    if (fit.key !== key) { setFit({ key, n: 0, done: false, part: 0, three: false }); setPage(0); return }
    if (!w || (fit.done && at >= words && fit.three)) return
    const look = () => {
      const hall = box.current!.firstElementChild!
      const over = hall.scrollHeight > hall.clientHeight + 1 || !fit.done && size === .72 && Math.min(w, h) < 600 // too small to read on a phone
      if (at >= words) { if (over || !fit.done) setFit({ ...fit, three: over, done: true }) } // the solat now and the times each get a page
      else if (over && fit.n < FITS.length - 1) setFit({ key, n: fit.n + 1, done: false, part: 0, three: false })
      else if (fit.done) return
      else if (fit.part < pages - 1) setFit({ ...fit, part: fit.part + 1 }) // every page has to fit before any is shown, so that their number stays the same
      else setFit({ ...fit, done: true })
    }
    let last = -1, same = 0
    const settle = () => { // the arch settles around the words over a few frames
      const { scrollHeight, clientHeight } = box.current!.firstElementChild!, now = scrollHeight - clientHeight
      same = now === last ? same + 1 : 0; last = now
      if (same < 3) tries.current = requestAnimationFrame(settle); else look()
    }
    const watch = () => { cancelAnimationFrame(tries.current); last = -1; tries.current = requestAnimationFrame(settle) }
    watch()
    const late = new ResizeObserver(watch) // in case it grows later, as when a font comes in
    if (fit.done) for (const x of [box.current!.firstElementChild!, ...box.current!.firstElementChild!.children]) late.observe(x)
    return () => { late.disconnect(); cancelAnimationFrame(tries.current) }
  }, [fit, key, w, h, size, box, at, words, pages])

  const long = ar.length, of = (a: string, b: string, c: string) => ({ fontSize: `calc(${long < 45 ? a : long < 130 ? b : c} * ${size})` })
  const verse = useMemo(() => <>
    {!(halves && at) && <p lang="ar" dir="rtl" className="on-sky font-[Amiri] leading-[1.7] text-balance" style={of('clamp(2.9rem, 6.4vw, 5.75rem)', 'clamp(1.8rem, 3.75vw, 3.4rem)', 'clamp(1.25rem, 2.2vw, 2rem)')}>{ar}</p>}
    {!(halves && !at) && <p lang={said} dir={isRtl(said) ? 'rtl' : 'ltr'} className="on-sky mt-1.5 font-title leading-snug text-balance" style={of('clamp(1.3rem, 2.1vw, 1.9rem)', 'clamp(1.1rem, 1.7vw, 1.5rem)', 'clamp(1rem, 1.35vw, 1.2rem)')}>{text}</p>}
    <p className="on-sky mt-1.5 text-balance" style={{ fontSize: `${.875 * Math.max(.86, size)}rem` }}>{src} · <bdi>HadeethEnc.com</bdi></p>
  </>, [ar, src, text, said, size, halves, at > 0]) // eslint-disable-line
  const turn = (d: 1 | -1) => setPage((p) => Math.min(pages - 1, Math.max(0, p + d)))
  const flip = useRef(turn); flip.current = turn
  useEffect(() => {
    if (!split) return
    const key = (e: KeyboardEvent) => { if (document.querySelector(OPEN)) return; if (e.key === 'PageDown') flip.current(1); if (e.key === 'PageUp') flip.current(-1) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [split])
  return (
    <main ref={box} className={cn('flex h-dvh flex-col overflow-hidden', !fit.done && 'invisible')}>
      <Hall className={cn('casts z-10 min-h-0 flex-1', fit.done && fit.n === FITS.length - 1 && 'overflow-y-auto')} room={fit.n > 0 && at >= words || fit.n >= FITS.length - 3 ? 'min-h-4' : 'min-h-[clamp(.5rem,5dvh,5rem)]'}
        header={<header className="flex items-center justify-between gap-2.5 px-[max(12px,4vw)] wide:gap-4 pt-2 tall:pt-5">
          <div className="min-w-min flex-1 leading-tight"><h1 tabIndex={-1} dir="ltr" className="text-xl font-bold rtl:text-right wide:text-2xl">Solat Director</h1><p className="text-sm max-tall:hidden">{s.place?.name}</p></div>
          <div className="flex min-w-0 items-center gap-2 wide:gap-3">
            <Button id="start" size="lg" className="min-h-[clamp(44px,2.75rem,56px)] min-w-0 shrink px-3 text-base wide:px-8 wide:text-lg" onClick={onStart}>{t('start')}</Button>
            <AppMenu s={s} set={set} t={t} />
          </div>
        </header>}
        sky={at < words || !times.got ? verse : at === words ? <NowSolat s={s} t={t} lang={lang} times={times} tall stack={h > w} /> : <h2 className="on-sky text-lg font-bold">{t('solatTimes')}</h2>}
        floor={<div className="mx-auto grid w-full max-w-[calc(1240px+8vw)] flex-[1_0_auto] content-evenly justify-items-center gap-2 px-[max(12px,4vw)] pt-1 pb-2 text-center tall:gap-4 tall:pt-[min(1rem,1.6dvh)] tall:pb-[min(1.5rem,2dvh)] wide:tall:min-h-[17dvh]">
          {!split && times.got && <NowSolat s={s} t={t} lang={lang} times={times} stack={h > w} />}
          {(pages > 1 || unfinished) && <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {pages > 1 && <PageButtons page={at} count={pages} turn={turn} t={t} />}
            {unfinished && <Button id="resume" variant="secondary" size={split ? 'default' : 'lg'} onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          </div>}
        </div>} />
      {/* the hall lies on top of this strip and casts its shadow on it */}
      {times.got && (!split || at === pages - 1) && <div id="times" className="shrink-0 bg-(--strip) pt-2 pb-2 text-(--strip-ink) wide:pb-3 tall:wide:pt-7 tall:wide:pb-8"><TimesList s={s} t={t} lang={lang} times={times} /></div>}
    </main>
  )
}
