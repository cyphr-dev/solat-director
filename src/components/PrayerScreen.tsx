import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { BookOpenTextIcon, CaseSensitiveIcon, ChevronLeftIcon, ChevronRightIcon, ContrastIcon, LogOutIcon, MaximizeIcon, MenuIcon, PaletteIcon, RotateCwSquareIcon, SettingsIcon, TimerIcon } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogOverlay, DialogPlace, DialogTitle, Leave, dialogBox } from '@/components/ui/dialog'
import { Check, Mark } from '@/components/Panel'
import { Border } from '@/components/Ornament'
import { Hall, Spot, useSize } from '@/components/Hall'
import { ScaleButtons } from '@/components/ScaleButtons'
import { SettingsDialog } from '@/components/SettingsDialog'
import { afterClose } from '@/lib/back'
import { useSwipe } from '@/lib/swipe'
import { cameraText } from '@/components/CameraTest'
import { CameraFollower } from '@/lib/camera'
import { Follower } from '@/lib/follow'
import { pageHtml, paginate, words, type Laid } from '@/lib/paginate'
import { lookName, nextLook, type SetSettings, type Settings } from '@/lib/settings'
import type { Step } from '@/lib/solat'
import type { T } from '@/lib/i18n'

const LAST = 9999 // "the last page", before the pages are counted

const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
interface Slide { key: number; html: string; role: 'in' | 'out' | ''; dir: 'fwd' | 'bwd'; hall?: ReactNode }
/** The page on screen, plus the one that is sliding away. A new page comes from the right, an earlier one from the left. */
function useSlides(order: number, html: string, hall?: ReactNode): Slide[] {
  const cur = useRef<{ order: number; html: string; key: number; hall?: ReactNode }>(null)
  const [out, setOut] = useState<Slide | null>(null)
  const [dir, setDir] = useState<'fwd' | 'bwd' | null>(null)
  const [key, setKey] = useState(0)
  useLayoutEffect(() => {
    const was = cur.current
    if (!html) return
    if (was && was.order !== order) {
      const d = order > was.order ? 'fwd' : 'bwd'
      setOut({ key: was.key, html: was.html, hall: was.hall, role: 'out', dir: d }); setDir(d); setKey(was.key + 1)
      cur.current = { order, html, hall, key: was.key + 1 }
    } else cur.current = { order, html, hall, key: was?.key ?? 0 }
  }, [order, html, hall])
  useEffect(() => { if (!out) return; const id = setTimeout(() => setOut(null), 300); return () => clearTimeout(id) }, [out])
  const now: Slide = { key, html, hall, role: dir ? 'in' : '', dir: dir ?? 'fwd' }
  return out ? [out, now] : [now]
}

/** Makes the words of a hall smaller, a step at a time, until all of them fit. */
function Fitted({ scale, children }: { scale: number; children: ReactNode }) {
  const [fonts, setFonts] = useState(0), [box, { w, h }] = useSize<HTMLDivElement>(), key = `${w} ${h} ${scale} ${fonts}`, [fit, setFit] = useState({ key, n: 0, done: false })
  useEffect(() => { const more = () => setFonts((n) => n + 1); document.fonts.addEventListener('loadingdone', more); return () => document.fonts.removeEventListener('loadingdone', more) }, [])
  useLayoutEffect(() => {
    if (fit.key !== key) { setFit({ key, n: 0, done: false }); return }
    if (!w || fit.done) return
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => { // once the arch has settled around the words
      const el = box.current!.firstElementChild!
      setFit({ key, n: el.scrollHeight > el.clientHeight + 1 && fit.n < 10 ? fit.n + 1 : fit.n, done: el.scrollHeight <= el.clientHeight + 1 || fit.n >= 10 })
    }) })
    return () => cancelAnimationFrame(id)
  }, [fit, key, w, box])
  return <div ref={box} data-tight={fit.n > 9 ? 'very' : fit.n > 8 ? 'yes' : undefined} style={{ '--fit': 1 - Math.min(8, fit.n) * .07 } as React.CSSProperties}>{children}</div>
}

export function PrayerScreen({ steps, at0, s, set, t, onEnd, onAdjust }: { steps: Step[]; at0: RefObject<{ i: number; p: number }>; s: Settings; set: SetSettings; t: T; onEnd: () => void; /** the settings open, or are gone */ onAdjust: (on: boolean) => void }) {
  const [at, setAt] = useState(at0.current)
  useEffect(() => { at0.current = at }, [at, at0])
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [laid, setLaid] = useState<Laid | null>(null)
  const [counts, setCounts] = useState<number[] | null>(null)
  const [warn, setWarn] = useState('')
  const [eye, setEye] = useState({ text: '', on: false })
  const [pointer, setPointer] = useState(true) // hides the resting mouse pointer, nothing else
  const [menu, setMenu] = useState(false), [adjust, setAdjust] = useState(false), [testing, setTesting] = useState(false), [stage, setStage] = useState<HTMLDivElement | null>(null)
  const over = menu || adjust // the solat waits behind what is open over it
  const text = useRef<HTMLDivElement>(null), probe = useRef<HTMLDivElement>(null), main = useRef<HTMLElement>(null), hide = useRef(0), menuButton = useRef<HTMLButtonElement>(null), refocus = useRef(false), overMenu = useRef(false)
  const step = steps[at.i], N = step.n, inRow = step.sets > 1 ? t('solatOf', { n: step.set, m: step.sets }) : ''
  const opts = useMemo(() => ({ translit: s.translit, meaning: s.meaning, scale: s.scale }), [s.translit, s.meaning, s.scale])

  /* pages */
  // While the settings are open their text size counts for everything, and the pages behind them don't follow it: they are to be the same afterwards.
  const shape = `${s.rot} ${innerWidth} ${innerHeight}`, held = useRef(''), shapeNow = useRef(shape); shapeNow.current = shape
  const measure = useCallback(() => {
    if (held.current === shapeNow.current) return
    if (held.current) held.current = shapeNow.current
    const c = getComputedStyle(text.current!), now = { w: parseFloat(c.width), h: parseFloat(c.height) }
    setBox((o) => (o.w === now.w && o.h === now.h ? o : now))
  }, [])
  useEffect(() => { const ro = new ResizeObserver(measure); ro.observe(text.current!); return () => ro.disconnect() }, [measure])
  useLayoutEffect(() => {
    if (!adjust) return
    held.current = shapeNow.current
    return () => { setTimeout(() => { onAdjust(false); requestAnimationFrame(() => { held.current = ''; if (text.current) { measure(); menuButton.current?.focus() } }) }, 260) } // after its closing animation
  }, [adjust, onAdjust, measure])
  const old = useRef<{ i: number; laid: Laid }>(null), keep = useRef<{ i: number; p: number; n?: number; from: number; pages: number }>(null)
  useLayoutEffect(() => {
    if (!box.w) return
    const next = paginate(step, text.current!, probe.current!, opts), had = old.current
    old.current = { i: at.i, laid: next }; setLaid(next)
    if (had?.i !== at.i) return
    // Same reading at a new size: stay at the ayah that was being read. However often the size changes, it is the one the reader turned to, so that changing back brings back the same page.
    const was = had.laid.pages, now = next.pages, p = Math.min(at.p, was.length - 1)
    if (keep.current?.i !== at.i || keep.current.p !== p) keep.current = { i: at.i, p, n: was[p]?.[0]?.n, from: p, pages: was.length }
    const { n, from, pages } = keep.current, k = n && pages !== now.length ? now.findIndex((x) => x?.some((u) => (u.n ?? 0) >= n)) : from
    const to = Math.max(0, Math.min(k, now.length - 1))
    keep.current.p = to
    if (to !== at.p) setAt({ i: at.i, p: to })
  }, [step, at.i, box, opts])
  const ready = laid?.step === step ? laid : null, count = ready?.pages.length ?? 1, p = Math.min(at.p, count - 1), page = ready?.pages[p] ?? null

  /* The slide number counts every page of the whole solat. The other readings are measured in the background. */
  useEffect(() => {
    if (!box.w) return
    let i = 0, id = 0; const all: number[] = []
    const work = () => {
      const t0 = performance.now()
      while (i < steps.length && performance.now() - t0 < 12) { all.push(paginate(steps[i], text.current!, probe.current!, opts).pages.length); i++ }
      if (i < steps.length) id = window.setTimeout(work, 30); else setCounts(all)
    }
    id = window.setTimeout(work, 350)
    return () => clearTimeout(id)
  }, [steps, box, opts])
  const total = counts?.reduce((a, b) => a + b, 0), slide = counts && counts.slice(0, at.i).reduce((a, b) => a + b, 0) + p + 1

  /* moving */
  // moving closes the menu, so that it never covers a new page. Switching a text off in the menu also changes the pages, and leaves it open.
  const last = steps.length
  const go = useCallback((i: number, page = 0) => { setMenu(false); setWarn(''); setAt({ i: Math.max(0, Math.min(last - 1, i)), p: page }) }, [last])
  const order = at.i * 10000 + p, html = step.units && !step.start ? (page ? pageHtml(page, ready!.size, step, opts) : '') : `<div class="title">${esc(step.name)}</div><p>${esc(step.sub)}</p>`
  const hall = useMemo(() => {
    if (!step.start && !step.done) return
    const [u] = step.start ? step.units! : []
    return (
      <Fitted scale={s.scale}><Hall className="h-full" room="room min-h-[7cqh]" sky={step.done
        ? <><h2 className="one on-sky" lang="ar-Latn">{step.sub}</h2><p className="on-sky">{step.name}</p></>
        : <><h2 className={step.start!.length > 12 ? 'long on-sky' : 'on-sky'} dir="auto">{step.start}</h2><p className="count on-sky">{inRow && <><b>{inRow}</b> · </>}{N} {t(step.takbir ? 'takbirs' : 'rakaat')}</p>
          {step.niat && <p lang="ar" dir="rtl" className="niat on-sky">{step.niat.ar}</p>}{step.niat && s.translit && <p lang="ar-Latn" dir="ltr" className="said on-sky"><i>{step.niat.tr}</i></p>}
          {(s.meaning || !step.niat) && <p dir="auto" className="said on-sky">{step.say}</p>}
          <p lang="ar" className="takbir on-sky">{u.ar}</p>
          {(s.translit || s.meaning) && <p className="extra on-sky">{s.translit && <i lang="ar-Latn">{u.tr}</i>}{s.translit && s.meaning && u.mean && ' · '}{s.meaning && <span lang={step.lang}>{u.mean}</span>}</p>}</>}
        // inside the frame, which is then as high as any other page
        foot={step.start && <p className="hands extra on-sky">{t('f_hands')}</p>} /></Fitted>
    )
  }, [step, N, inRow, t, s.translit, s.meaning, s.scale])
  const slides = useSlides(order, html, hall)
  const next = useCallback(() => { setMenu(false); if (step.done) onEnd(); else if (p < count - 1) setAt({ i: at.i, p: p + 1 }); else go(at.i + 1) }, [step, p, count, at.i, go, onEnd])
  const back = useCallback(() => { setMenu(false); if (p > 0) setAt({ i: at.i, p: p - 1 }); else if (at.i > 0) go(at.i - 1, LAST) }, [p, at.i, go])
  const showPointer = useCallback(() => { setPointer(true); clearTimeout(hide.current); hide.current = window.setTimeout(() => setPointer(false), 3000) }, [])
  useEffect(() => { showPointer(); return () => clearTimeout(hide.current) }, [showPointer])

  const closeMenu = () => { refocus.current = true; setMenu(false) } // closed by hand, not by a new page: the focus goes back to its button

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (adjust || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const onButton = (document.activeElement as HTMLElement | null)?.matches?.('button:focus-visible, :root[data-pad] button')
      if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || ([' ', 'Enter'].includes(e.key) && !onButton)) { e.preventDefault(); next() }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back() }
      else if (e.key === 'Escape') onEnd() // an open menu takes Escape for itself
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [next, back, onEnd, adjust])

  // With large buttons on, only the buttons turn pages.
  useSwipe(stage?.parentElement ?? null, !over && !s.bigButtons, (d) => { if (d > 0) next(); else back() })

  const click = (e: MouseEvent) => {
    const on = e.target as Element, touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch'
    if (on.closest('button')) return
    if (over || overMenu.current) return // that press closed the menu
    if (touch && on.closest('#info')) return // a finger that just missed a button
    if (s.bigButtons) return // with large buttons, a stray click moves nothing
    const r = main.current!.getBoundingClientRect(), y = (e.clientY - r.top) / r.height
    const x = s.rot === 90 ? y : s.rot === 270 ? 1 - y : (e.clientX - r.left) / r.width
    if (touch && x < .22) back(); else next()
  }

  /* Time turns pages only while the body keeps its position. It never moves on to the next position. */
  const timed = s.timed && !over && !(step.after && step.times) && !!ready && !step.start && !step.done && (p < count - 1 || steps[at.i + 1]?.cls === step.cls)
  const nextRef = useRef(next); nextRef.current = next
  // A repeated tasbih counts itself, one every second and a half. With the timer off, only the number of times shows.
  const counting = s.timed && !over && !!step.after && !!step.times && !!ready
  const [said, setSaid] = useState(1)
  useEffect(() => { setSaid(1); if (!counting) return; const id = setInterval(() => setSaid((n) => n + 1), 1500); return () => clearInterval(id) }, [counting, at.i])
  useEffect(() => { if (counting && said > step.times!) nextRef.current() }, [counting, said, step])
  const pageMs = 2000 + ((page ? page.reduce((a, u) => a + words(u.ar).length, 0) : 4) / s.pace) * 60000
  useEffect(() => {
    if (!timed) return
    const id = setTimeout(() => nextRef.current(), pageMs)
    return () => clearTimeout(id)
  }, [timed, pageMs, at.i, p])

  /* camera */
  const now = useRef({ i: 0, rot: s.rot, wait: false, steps }); now.current = { steps, i: at.i, rot: s.rot, wait: adjust }
  useEffect(() => {
    if (!s.camera || testing) return // the camera test needs it
    const f = new Follower()
    const cam = new CameraFollower(() => now.current.rot, (c) => setEye({ text: cameraText(c, t), on: false }), (r) => {
      const { i, steps } = now.current, st = steps[i], text = t(!r.ready ? 'f_still' : st.start ? 'f_hands' : r.seen || r.state === 'down' ? 'f_on' : 'f_lost')
      setEye((e) => (e.text === text && e.on === r.ready ? e : { text, on: r.ready }))
      if (now.current.wait) return
      const m = f.next(steps, i, r, performance.now())
      if (m.go !== undefined) { now.current.i = m.go; go(m.go) }
      if (m.warn !== undefined) setWarn(!m.warn ? '' : 'stand' in m.warn ? t('warnStand', { r: m.warn.stand, n: steps[now.current.i].n }) : t('warnSit', { s: m.warn.sit }))
    })
    cam.start()
    return () => cam.stop()
  }, [s.camera, testing, t, go])

  /* keep the screen awake, where the browser allows it */
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, off = false
    const ask = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { if (off) l.release(); else lock = l }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask)
    return () => { off = true; document.removeEventListener('visibilitychange', ask); lock?.release() }
  }, [])

  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}) }
  return (
    <div id="pray" onClick={click} onContextMenu={(e) => { e.preventDefault(); if (!over && !overMenu.current && (e.nativeEvent as globalThis.PointerEvent).pointerType !== 'touch') back() }}
      onPointerDownCapture={() => { overMenu.current = over }}
      onPointerMove={(e: PointerEvent) => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) showPointer() }}>
      <div id="stage" ref={setStage} data-rot={s.rot} data-step={at.i} data-page={p} data-pages={count} className={pointer || over || s.bigButtons ? 'show' : ''} style={{ '--k': s.scale } as React.CSSProperties}>
        <p className="sr-only" role="status">{`${inRow && inRow + '. '}${t(step.takbir ? 'takbirN' : 'rakaatN', { n: step.r })} ${t('ofN', { n: N })}. ${step.name}, ${step.sub}.${slide ? ` ${t('page', { a: slide, b: total! })}.` : ''}`}</p>
        <div id="deck">
          <aside id="info" aria-label={t('rakaat')}>
            <Card id="count" className="card" dir="ltr" role="group" aria-label={`${t(step.takbir ? 'takbirN' : 'rakaatN', { n: step.r })} ${t('ofN', { n: N })}`}><span id="big">{step.r}<small>/{N}</small></span>
              <div><div>{t(step.takbir ? 'takbirs' : 'rakaat')}</div>{inRow && <div id="set">{inRow}</div>}<div id="dots">{Array.from({ length: N }, (_, k) => <i key={k} className={step.done || k + 1 < step.r ? 'on' : k + 1 === step.r ? 'now' : ''} />)}</div></div></Card>
            <Card id="pos" className="card">
              <Spot pose={step.pose} />
              <div><h1 tabIndex={-1}>{step.name}</h1><span>{step.sub}</span>
                <p id="say">{step.units && step.move ? <>{t('asMove')} <em lang="ar-Latn">Allāhu akbar</em>{step.times && <> · <em>{t('times', { n: step.times })}</em></>}</> : step.times ? <em className="tabular-nums">{counting ? <bdi dir="ltr">{Math.min(said, step.times)} / {step.times}</bdi> : t('times', { n: step.times })}</em> : null}</p>
              </div>
            </Card>
            <Card id="foot" className="card">
              <div id="pager" dir="ltr">
                {!s.bigButtons && <Button variant="outline" size="icon" aria-label={t('back')} title={t('back')} onClick={back}><ChevronLeftIcon aria-hidden="true" /></Button>}
                <span id="slide" className="tabular-nums" aria-label={slide ? t('page', { a: slide, b: total! }) : undefined}>{slide ? `${slide} / ${total}` : ''}</span>
                {!s.bigButtons && <Button variant="outline" size="icon" aria-label={t('next')} title={t('next')} onClick={next}><ChevronRightIcon aria-hidden="true" /></Button>}
              </div>
              {s.camera && <span id="eye" className={eye.on ? 'on' : ''}>{eye.text}</span>}
              <div id="keys">
                <ScaleButtons scale={s.scale} set={set} t={t} />
                <Button id="menu" variant="outline" size="icon" ref={menuButton} aria-label={t('menu')} title={t('menu')} aria-haspopup="dialog" aria-expanded={menu} onClick={() => { refocus.current = false; setMenu(true) }}><MenuIcon aria-hidden="true" /></Button>
              </div>
            </Card>
          </aside>
          <main id="main" ref={main}>
            <div id="text" ref={text}>{slides.map((x) => { const p = { className: `slide ${x.hall ? 'hall' : ''} ${x.role} ${x.dir}`, 'aria-hidden': x.role === 'out' }; return x.hall ? <div key={x.key} {...p}>{x.hall}</div> : <div key={x.key} {...p} dangerouslySetInnerHTML={{ __html: x.html }} /> })}</div>
            <div id="probe" ref={probe} aria-hidden="true" />
            {!hall && <><Border T={14} className="edging top-0" /><Border T={14} className="edging bottom-0" /></>}
          </main>
          {/* inside the stage, so that it turns with the screen */}
          <Dialog open={menu} onOpenChange={(o) => { if (!o) closeMenu() }}>
            <DialogOverlay className="absolute z-2" />
            <div id="shade"><DialogPrimitive.Content id="tools" data-slot="dialog-content" aria-describedby={undefined} className={dialogBox} onCloseAutoFocus={() => { if (refocus.current) menuButton.current?.focus() }}>
              <DialogTitle>{t('menu')}</DialogTitle>
              <Check id="menuTranslit" icon={CaseSensitiveIcon} on={s.translit} set={(translit) => set({ translit })}>{t('translit')}</Check>
              <Check id="menuMeaning" icon={BookOpenTextIcon} on={s.meaning} set={(meaning) => set({ meaning })}>{t('meaning')}</Check>
              <Check id="menuTimer" icon={TimerIcon} on={s.timed} set={(timed) => set({ timed })}>{t('pageTimer')}</Check>
              <Check id="menuContrast" icon={ContrastIcon} on={s.contrast} set={(contrast) => set({ contrast })}>{t('contrast')}</Check>
              <Button variant="outline" onClick={() => set((o) => ({ look: nextLook(o.look) }))}><Mark of={PaletteIcon} />{t('colours')}<span>{lookName(s.look, t)}</span></Button>
              <Button variant="outline" onClick={() => set((o) => ({ rot: ({ 0: 90, 90: 270, 270: 0 } as const)[o.rot] }))}><Mark of={RotateCwSquareIcon} />{t('turnScreen')}</Button>
              <Button id="allSettings" variant="outline" onClick={() => { refocus.current = false; setMenu(false); afterClose(() => { onAdjust(true); setAdjust(true) }) }}><Mark of={SettingsIcon} />{t('settings')}</Button>
              <Button variant="outline" onClick={() => { full(); closeMenu() }}><Mark of={MaximizeIcon} />{t('fullScreen')}</Button>
              <Button className="border border-transparent" onClick={onEnd}><Mark of={LogOutIcon} className="rtl:-scale-x-100" />{t('endSolat')}</Button>
              <DialogClose label={t('close')} />
            </DialogPrimitive.Content></div>
          </Dialog>
          {s.bigButtons && <nav id="nav" aria-label={t('moves')}><Button variant="outline" onClick={back}>{t('back')}</Button><Button className="go" onClick={next}>{step.done ? t('end') : t('next')}</Button><Button variant="outline" onClick={onEnd}>{t('end')}</Button></nav>}
        </div>
        <DialogPlace.Provider value={{ in: stage, turned: !!s.rot }}><Leave>{adjust && <SettingsDialog s={s} set={set} t={t} onClose={() => setAdjust(false)} onTest={setTesting} />}</Leave></DialogPlace.Provider>
        {warn && <Alert id="warn">{warn}</Alert>}
      </div>
    </div>
  )
}
