import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AppMenu } from '@/components/AppMenu'
import { clear, Hall, useSize, type Room } from '@/components/Hall'
import { PageButtons, rem, useTurning } from '@/components/Pages'
import { NowSolat, TimesList, useTimes } from '@/components/SolatTimes'
import { hadithIn, letters, part, readFor } from '@/lib/hadith'
import { OPEN } from '@/lib/back'
import { cn } from '@/lib/utils'
import type { SetSettings, Settings } from '@/lib/settings'
import { isRtl, menuLang, type T } from '@/lib/i18n'

/** Font sizes of the Arabic and the meaning on one page, by the length of the Arabic, and how much faster the Arabic shrinks: short ones begin much larger than they need to be read. */
const sizes = (n: number): [string, string, number] => (n < 45 ? ['clamp(2.9rem, 6.4vw, 5.75rem)', 'clamp(1.3rem, 2.1vw, 1.9rem)', 2] : n < 130 ? ['clamp(1.8rem, 3.75vw, 3.4rem)', 'clamp(1.1rem, 1.7vw, 1.5rem)', 1.75] : ['clamp(1.25rem, 2.2vw, 2rem)', 'clamp(1rem, 1.35vw, 1.2rem)', 1])
/** The same when the pages turn, where each one holds less. */
const TURNED = { ar: 'clamp(1.5rem, 3vw, 2.75rem)', mean: 'clamp(1.15rem, 1.75vw, 1.65rem)' }
/** The sizes tried for those, each with the most pages it may take: the fewest pages first, then the largest words. */
const INSIDE = [2, 3, 4, 5, 6].flatMap((n) => [1.25, 1.12, 1, .9].map((size) => [size, n])).concat([[.82, 6], [.9, 8], [.82, 8]]), APART = [[1, 4], [.9, 6], [.8, 20]]
const AR = 'on-sky font-[Amiri] leading-[1.7] text-balance', MEAN = 'on-sky font-title leading-snug text-balance'
/** The controls in the frame: circles, and a pill of the same height around the dots. A finger may land a little outside a circle. */
const RING = 'on-dark h-[clamp(36px,2.25rem,40px)] rounded-full border border-white/30 bg-white/10 text-white [:root[data-contrast]_&]:border-white!'
const ROUND = `${RING} relative w-[clamp(36px,2.25rem,40px)] after:absolute after:-inset-1 after:rounded-full hover:bg-white/25 hover:text-white dark:hover:bg-white/25 [&_svg]:size-[18px]!`
interface Piece { ar: boolean; text: string }
/** Cuts a hadith into pages that fit the room, the Arabic first and then the meaning. */
function cut({ ar, text }: { ar: string; text: string }, said: string, room: Room, box: HTMLElement, tries: number[][]) {
  box.style.maxWidth = `${room.w * 1.74}px`
  const p = box.firstElementChild as HTMLElement
  const fits = (x: Piece, size: number) => {
    p.className = x.ar ? AR : MEAN; p.lang = x.ar ? 'ar' : said; p.dir = x.ar || isRtl(said) ? 'rtl' : 'ltr'; p.style.fontSize = `calc(${x.ar ? TURNED.ar : TURNED.mean} * ${size})`; p.textContent = x.text
    return clear(box.children, room) + p.offsetHeight <= room.tall && p.scrollWidth <= p.clientWidth + 1
  }
  const pages = (of: Piece, size: number, most: number) => { for (let n = 1; n <= most; n++) { const all = part(of.text, n, of.ar ? 'ar' : said).map((text) => ({ ...of, text })); if (all.every((x) => fits(x, size))) return all } }
  for (const [size, most] of tries) {
    const a = pages({ ar: true, text: ar }, size, most - 1), b = a && pages({ ar: false, text }, size, most - a.length)
    if (a && b) return { size, pieces: [...a, ...b] }
  }
}
const FOOTNOTE = .6875 // in rem
/** Where the hadith stands and who published it, as small as a footnote. On one line, which shrinks to fit, but not below 11 px. Where that isn't enough, each gets a line. */
function Source({ src, className }: { src: string; className: string }) {
  const line = useRef<HTMLParagraphElement>(null), [{ size, two }, setFit] = useState({ size: 1, two: false })
  useLayoutEffect(() => {
    const el = line.current!, room = el.parentElement!
    const read = () => {
      const pen = document.createElement('canvas').getContext('2d')!, full = FOOTNOTE * rem(), have = parseFloat(room.style.maxWidth) - 8
      pen.font = `${full}px ${getComputedStyle(el).fontFamily}`
      const size = Math.min(1, have / pen.measureText(`${src} · HadeethEnc.com`).width), two = size < 11 / full - .001
      if (have > 0) setFit((o) => (o.two === two && Math.abs(o.size - (two ? 1 : size)) < .004 ? o : { size: two ? 1 : size, two }))
    }
    read()
    const ro = new ResizeObserver(read); ro.observe(room)
    return () => ro.disconnect()
  })
  return (
    <p ref={line} className={cn('on-sky whitespace-nowrap text-white/85 [:root[data-contrast]_&]:text-white', className)} style={{ fontSize: `${FOOTNOTE * size}rem` }}>
      <bdi>{src}</bdi>{two ? <br /> : ' · '}<bdi>HadeethEnc.com</bdi>
    </p>
  )
}
/** For trying things out with `npm run dev`: ?hadith=muslim-802 in the address shows that one. Left out of the built app. */
const chosen = import.meta.env.DEV ? new URLSearchParams(location.search).get('hadith')?.toLowerCase() : undefined
/** whole: the hadith fits on one page with the solat times. inside: it turns its pages in the frame, and nothing else moves. apart: not even that fits, as with very large text on a small phone, so the solat times come first and the hadith on the pages after them.
    step: how far one page has been tried, first as small as is easy to read, then full size, then between, then small again. three: the solat now and the times each get a page. tight: how much less room to count on, once a page has come out too tall. */
interface Fit { key: string; mode: 'whole' | 'inside' | 'apart'; size: number; least: number; step: number; three?: boolean; pieces?: Piece[]; tight: number; done: boolean }
/** Fits found before, so coming back to this page shows it at once. */
const found = new Map<string, Fit>()
const PHOTO = new URLSearchParams(location.search).get('p') as 'a' | 'b' | null // draft
const still = matchMedia('(prefers-reduced-motion: reduce)')

export function Home({ s, set, t, onStart, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onStart: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [box, { w, h }] = useSize<HTMLElement>(), times = useTimes(s, set), lang = menuLang(s.lang)
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const { said, list } = useMemo(() => hadithIn(s.lang), [s.lang]), hadith = (chosen && list.find((x) => `-${x.src.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`.endsWith(`-${chosen}`))) || list[day % list.length], { ar, src, text } = hadith, [arSize, textSize, faster] = sizes(letters(ar))

  // Shown once the fonts and the place are in, so that nothing changes after. Neither is waited for long.
  const [fonts, setFonts] = useState(false), [late, setLate] = useState(false), ready = late || fonts && !!times.got
  useEffect(() => { document.fonts.ready.then(() => setFonts(true)); const id = setTimeout(() => setLate(true), 1200); return () => clearTimeout(id) }, [])
  const key = [w, h, s.scale, s.lang, day, !!times.got, unfinished?.name, unfinished?.r].join('|')
  const start = (): Fit => found.get(key) ?? { key, mode: 'whole', size: 0, least: 0, step: 0, tight: 0, done: false }
  const [fit, setFit] = useState(start), { mode, pieces, done } = fit, whole = mode === 'whole', inside = mode === 'inside', apart = mode === 'apart', size = fit.size || 1
  const [want, setWant] = useState(0), [page, setPage] = useState(0), [seen, setSeen] = useState(0) // the page asked for, the one that is up, and the one that can be seen: they fade into each other
  const first = apart && times.got ? (fit.three ? 2 : 1) : 0, pages = first + (pieces?.length ?? 1) // the solat pages, then the hadith
  const at = !done ? (apart && fit.three === undefined ? 0 : first) : Math.min(apart ? want : page, pages - 1), piece = pieces?.[at - first]
  const tries = useRef(0), meaning = useRef<HTMLParagraphElement>(null), probe = useRef<HTMLDivElement>(null), room = useRef<Room>(null)
  useLayoutEffect(() => {
    if (fit.key !== key) { setFit(start()); setWant(0); setPage(0); setSeen(0); return }
    if (!w || !ready) return
    if (whole && !fit.size) { // the smallest size: 14 px for the meaning, at the usual text size
      const least = Math.min(1, .875 * rem() / parseFloat(getComputedStyle(meaning.current!).fontSize))
      setFit({ ...fit, size: least, least }); return
    }
    const next = (x: Partial<Fit>) => { const f = { ...fit, ...x }; if (f.done) found.set(key, f); setFit(f) }
    const look = () => {
      const hall = box.current!.firstElementChild!, by = hall.scrollHeight - hall.clientHeight, over = by > 1
      if (whole) {
        if (done ? by > 6 : over && (!fit.step || fit.step === 3)) next({ mode: 'inside', done: false })
        else if (done) return
        else if (!fit.step && fit.least < 1) next({ size: 1, step: 1 })
        else if (over && fit.step === 1) next({ size: (1 + fit.least) / 2, step: 2 })
        else next(over ? { size: fit.least, step: 3 } : { done: true })
      } else if (done) { // too tall after all, as when a font comes in late
        if (by > 6 && at >= first && fit.tight < 60) next({ tight: fit.tight + by + 2, pieces: undefined, done: false })
      } else if (apart && fit.three === undefined) next({ three: over && !!times.got })
      else {
        const got = !(inside && over) && room.current && cut(hadith, said, { ...room.current, tall: room.current.tall - fit.tight }, probe.current!, inside ? INSIDE : APART)
        probe.current!.firstElementChild!.textContent = ''
        if (got) next({ ...got, done: true })
        else if (inside) next({ mode: 'apart' })
        else next({ size: .8, pieces: [{ ar: true, text: ar }, { ar: false, text }], tight: 99, done: true }) // these may scroll
      }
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
    if (done) for (const x of [box.current!.firstElementChild!, ...box.current!.firstElementChild!.children]) grown.observe(x)
    return () => { grown.disconnect(); cancelAnimationFrame(tries.current) }
  }, [fit, key, w, ready, box, at]) // eslint-disable-line

  const turn = (d: 1 | -1) => { if (pages > 1) setWant((p) => (inside ? (p + d + pages) % pages : Math.min(pages - 1, Math.max(0, p + d)))) }
  useTurning(box, turn)
  useEffect(() => { if (!inside || want === page) return; const id = setTimeout(() => setPage(want), still.matches ? 0 : 280); return () => clearTimeout(id) }, [inside, want, page])
  useEffect(() => { const id = setTimeout(() => setSeen(page), 60); return () => clearTimeout(id) }, [page]) // the arch has settled around the new words by then
  // The pages turn by themselves, each after the time it takes to read. They wait while something is open over them, or while a keyboard or a remote is on the frame's buttons, except when it has just pressed Play.
  const flip = useRef(turn), asked = useRef(false); flip.current = turn
  const auto = inside && done && !s.hold && !still.matches
  useEffect(() => {
    if (!auto || !pieces) return
    const full = readFor(pieces[want].text, pieces[want].ar); let left = full
    const id = setInterval(() => {
      if (document.hidden || document.querySelector(OPEN) || document.querySelector(asked.current ? '[data-turn]:focus-visible' : ':is([data-turn], #hold):focus-visible')) left = full
      else if ((left -= 500) <= 0) { left = full; flip.current(1) }
    }, 500)
    return () => clearInterval(id)
  }, [auto, pieces, want])

  const low = w < 600 && h < 700 // a phone with little height left by its browser
  const words = useMemo(() => {
    if (!whole) return piece && <p lang={piece.ar ? 'ar' : said} dir={piece.ar || isRtl(said) ? 'rtl' : 'ltr'} className={piece.ar ? AR : MEAN} style={{ fontSize: `calc(${piece.ar ? TURNED.ar : TURNED.mean} * ${size})` }}>{piece.text}</p>
    return <>
      <p lang="ar" dir="rtl" className={AR} style={{ fontSize: `calc(${arSize} * ${size ** faster})` }}>{ar}</p>
      <p ref={meaning} lang={said} dir={isRtl(said) ? 'rtl' : 'ltr'} className={cn(MEAN, 'mt-1.5')} style={{ fontSize: `calc(${textSize} * ${size})` }}>{text}</p>
      <Source src={src} className="mt-1.5" />
    </>
  }, [whole, piece, ar, src, text, said, size, arSize, textSize, faster])
  const Tool = ({ d }: { d: 1 | -1 }) => { const I = d < 0 ? ChevronLeftIcon : ChevronRightIcon; return <Button data-turn={d < 0 ? 'back' : 'next'} variant="ghost" size="icon" className={ROUND} aria-label={t(d < 0 ? 'back' : 'next')} title={t(d < 0 ? 'back' : 'next')} onClick={() => turn(d)}><I aria-hidden="true" className="rtl:-scale-x-100" /></Button> }
  const source = <Source src={src} className="pt-1" />
  const foot = whole || at < first ? undefined : apart ? <>{source}<div className="h-2" /></> : <>
    {/* a screen reader gets the whole hadith at once, and isn't told of each turn */}
    <div className="sr-only"><p lang="ar" dir="rtl">{ar}</p><p lang={said} dir={isRtl(said) ? 'rtl' : 'ltr'}>{text}</p></div>
    {source}
    <div className="mt-1.5 mb-[clamp(4px,min(1.3vw,(100dvh-500px)*.045),16px)] flex items-center justify-center gap-2">
      {Tool({ d: -1 })}<span aria-hidden="true" className={cn(RING, 'flex min-w-0 items-center justify-center gap-[6px] px-3')}>{Array.from({ length: pages }, (_, i) => <i key={i} className={cn('h-[6px] rounded-full transition-all duration-300', i === want ? 'w-[16px] bg-white' : 'w-[6px] bg-white/50')} />)}</span>{Tool({ d: 1 })}
      {!still.matches && <Button id="hold" variant="ghost" size="icon" className={ROUND} aria-label={t(s.hold ? 'play' : 'pause')} title={t(s.hold ? 'play' : 'pause')} onBlur={() => { asked.current = false }} onClick={() => { asked.current = s.hold; set({ hold: !s.hold }) }}>{s.hold ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}</Button>}
    </div>
  </>
  return (
    <main ref={box} className={cn('flex h-dvh flex-col overflow-hidden', !(done && fit.key === key) && 'invisible')}>
      <Hall photo={PHOTO ?? undefined} className={cn('casts z-10 min-h-0 flex-1', apart && fit.tight > 60 && 'overflow-y-auto')} foot={foot} onRoom={(r) => { room.current = r }} words={inside ? { 'aria-hidden': true, onClick: () => { if (getSelection()?.isCollapsed ?? true) turn(1) }, className: cn('cursor-pointer transition-opacity duration-300', (want !== page || seen !== page) && 'opacity-0') } : undefined}
        room={low || apart ? 'min-h-4' : 'min-h-[clamp(.5rem,5dvh,5rem)]'}
        header={<header className="flex items-center justify-between gap-2.5 px-[max(12px,4vw)] wide:gap-4 pt-2 tall:pt-5">
          <div className="min-w-min flex-1 leading-tight"><h1 tabIndex={-1} dir="ltr" className="text-xl font-bold rtl:text-right wide:text-2xl">Solat Director</h1><p className={cn('text-sm max-tall:hidden', low && 'hidden')}>{s.place?.name}</p></div>
          <div className="flex min-w-0 items-center gap-2 wide:gap-3">
            <Button id="start" size="lg" className="min-h-[clamp(44px,2.75rem,56px)] min-w-0 shrink px-3 text-base wide:px-8 wide:text-lg" onClick={onStart}>{t('start')}</Button>
            <AppMenu s={s} set={set} t={t} />
          </div>
        </header>}
        sky={at >= first ? words : at === 0 ? <NowSolat s={s} t={t} lang={lang} times={times} tall stack={h > w} /> : <h2 className="on-sky text-lg font-bold">{t('solatTimes')}</h2>}
        floor={<div className={cn('mx-auto grid w-full max-w-[calc(1240px+8vw)] content-evenly justify-items-center gap-2 px-[max(12px,4vw)] pt-1 pb-2 text-center tall:gap-4 tall:pt-[min(1rem,1.6dvh)] tall:pb-[min(1.5rem,2dvh)] wide:tall:min-h-[17dvh]', foot ? 'shrink-0' : 'flex-[1_0_auto]')}>
          {!apart && times.got && <NowSolat s={s} t={t} lang={lang} times={times} stack={h > w} />}
          {(apart || unfinished) && <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {apart && <PageButtons page={at} count={pages} turn={turn} t={t} />}
            {unfinished && <Button id="resume" variant="secondary" size={!whole ? 'default' : 'lg'} onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          </div>}
        </div>} />
      {/* the hall lies on top of this strip and casts its shadow on it */}
      {times.got && (!apart || at === first - 1) && <div id="times" className={cn('shrink-0 bg-(--strip) pt-2 pb-2 text-(--strip-ink) wide:pb-3 tall:wide:pt-7 tall:wide:pb-8', low && 'py-1 [&_li]:pt-1 [&_li]:pb-2.5')}><TimesList s={s} t={t} lang={lang} times={times} /></div>}
      <div ref={probe} aria-hidden="true" className="invisible absolute top-0 left-0 flex w-full flex-col items-center text-center"><p /></div>
    </main>
  )
}
