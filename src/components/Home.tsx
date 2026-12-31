import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AppMenu } from '@/components/AppMenu'
import { Hall, useSize } from '@/components/Hall'
import { PageButtons } from '@/components/Pages'
import { NextSolat, TimesList, useTimes } from '@/components/SolatTimes'
import hadith from '@/data/hadith.json'
import { OPEN } from '@/lib/back'
import { cn } from '@/lib/utils'
import type { SetSettings, Settings } from '@/lib/settings'
import { menuLang, type T } from '@/lib/i18n'

/** Ways to fit the display, tried in this order: the size of the hadith, and whether the solat times go on a page of their own. The last two also give the lattice less room. */
const FITS: [size: number, split: boolean][] = [[1, false], [.85, false], [.72, false], [1, true], [.85, true], [.7, true], [.6, true], [.6, true], [.5, true]]

const LAY = new URLSearchParams(location.search).get('h') // mockup only
export function Home({ s, set, t, onStart, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onStart: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [box, { w, h }] = useSize<HTMLElement>(), times = useTimes(s, set), lang = menuLang(s.lang)
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const { ar, src, mean } = hadith[day % hadith.length], means = mean as Record<string, string>
  const said = means[s.lang] ? s.lang : s.lang.startsWith('zh') ? 'zh' : 'en'

  const [page, setPage] = useState(0), [fonts, setFonts] = useState(false), key = [w, h, s.scale, s.lang, day, !!times.got, !!unfinished, fonts].join()
  const [fit, setFit] = useState({ key, n: 0, done: false }), [size, split] = FITS[fit.n], [three, setThree] = useState(false), pages = !split ? 1 : three ? 3 : 2, at = Math.min(page, pages - 1)
  useEffect(() => { document.fonts.ready.then(() => setFonts(true)) }, [])
  const tries = useRef(0)
  useLayoutEffect(() => {
    if (fit.key !== key) { setFit({ key, n: 0, done: false }); setPage(0); setThree(false); return }
    if (!w || (fit.done && (at === 0 || three))) return
    let id = 0
    const look = () => { // two frames later, once the arch has settled around the words
      const hall = box.current!.firstElementChild!
      const over = hall.scrollHeight > hall.clientHeight + 1
      if (fit.done) { if (over) setThree(true) } // the next solat and the times each get a page
      else if (over && fit.n < FITS.length - 1) setFit({ key, n: fit.n + 1, done: false }); else setFit({ key, n: fit.n, done: true })
    }
    tries.current = requestAnimationFrame(() => { id = requestAnimationFrame(look) })
    return () => { cancelAnimationFrame(tries.current); cancelAnimationFrame(id) }
  }, [fit, key, w, box, at, three])

  const long = ar.length, of = (a: string, b: string, c: string) => ({ fontSize: `calc(${long < 45 ? a : long < 130 ? b : c} * ${size})` })
  const verse = useMemo(() => <>
    <p lang="ar" dir="rtl" className="on-sky font-[Amiri] leading-[1.7] text-balance" style={of('clamp(2.9rem, 6.4vw, 5.75rem)', 'clamp(1.8rem, 3.75vw, 3.4rem)', 'clamp(1.25rem, 2.2vw, 2rem)')}>{ar}</p>
    <p lang={said} className="on-sky mt-1.5 font-title leading-snug text-balance" style={of('clamp(1.3rem, 2.1vw, 1.9rem)', 'clamp(1.1rem, 1.7vw, 1.5rem)', 'clamp(1rem, 1.35vw, 1.2rem)')}>{means[said]}</p>
    <p className="on-sky mt-1.5 text-balance" style={{ fontSize: `${.875 * Math.max(.7, size)}rem` }}>{src}{said !== 'en' && ` · ${t('aiMeaning')}`}</p>
  </>, [ar, src, means, said, size, t]) // eslint-disable-line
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
      <Hall className={cn('casts z-10 min-h-0 flex-1', fit.done && fit.n === FITS.length - 1 && 'overflow-y-auto')} room={fit.n > 0 && at > 0 || fit.n >= FITS.length - 2 ? 'min-h-4' : 'min-h-[clamp(.5rem,5dvh,5rem)]'}
        header={<header className="flex items-center justify-between gap-2.5 px-[max(12px,4vw)] wide:gap-4 pt-2 tall:pt-5">
          <div className="min-w-min flex-1 leading-tight"><h1 tabIndex={-1} dir="ltr" className="text-xl font-bold rtl:text-right wide:text-2xl">Solat Director</h1><p className="text-sm max-tall:hidden">{s.place?.name}</p></div>
          <div className="flex min-w-0 items-center gap-2 wide:gap-3">
            <Button id="start" size="lg" className="min-h-[clamp(44px,2.75rem,56px)] min-w-0 shrink px-3 text-base wide:px-8 wide:text-lg" onClick={onStart}>{t('start')}</Button>
            <AppMenu s={s} set={set} t={t} />
          </div>
        </header>}
        sky={at === 0 || !times.got ? (LAY === 'b' && !split && times.got ? <><NextSolat s={s} t={t} lang={lang} times={times} tall big /><i className="mt-[clamp(.4rem,1.8dvh,1.2rem)] mb-[clamp(.6rem,2.6dvh,1.75rem)] h-px w-24 bg-white/45" />{verse}</> : verse) : at === 1 ? <NextSolat s={s} t={t} lang={lang} times={times} tall /> : <h2 className="on-sky text-lg font-bold">{t('solatTimes')}</h2>}
        foot={LAY === 'a' && !split && times.got && <div className="on-sky flex flex-col items-center px-3 pb-[clamp(.4rem,3.4dvh,2.25rem)] text-center text-white"><i className="mb-[clamp(.4rem,2.2dvh,1.4rem)] h-px w-2/3 max-w-xl bg-linear-to-r from-transparent via-white/60 to-transparent" /><NextSolat s={s} t={t} lang={lang} times={times} tall={w < 640} /></div>}
        floor={<div className={`mx-auto grid w-full max-w-[calc(1240px+8vw)] content-evenly justify-items-center gap-2 px-[max(12px,4vw)] pt-1 pb-2 text-center tall:gap-4 tall:pt-4 tall:pb-6 ${LAY ? '' : 'flex-[1_0_auto] wide:tall:min-h-[17dvh]'}`}>
          {!LAY && !split && times.got && <NextSolat s={s} t={t} lang={lang} times={times} />}
          {(split && times.got || unfinished) && <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {split && times.got && <PageButtons page={at} count={pages} turn={turn} t={t} />}
            {unfinished && <Button id="resume" variant="secondary" size={split ? 'default' : 'lg'} onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          </div>}
        </div>} />
      {/* the hall lies on top of this strip and casts its shadow on it */}
      {times.got && (!split || at === pages - 1) && <div id="times" className="shrink-0 bg-(--strip) pt-2 pb-2 text-(--strip-ink) wide:pb-3 tall:wide:pt-7 tall:wide:pb-8"><TimesList s={s} t={t} lang={lang} times={times} /></div>}
    </main>
  )
}
