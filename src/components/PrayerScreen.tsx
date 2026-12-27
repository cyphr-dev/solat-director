import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, MenuIcon, XIcon } from 'lucide-react'
import { Figure } from '@/components/Figure'
import { ScaleButtons } from '@/components/ScaleButtons'
import { cameraText } from '@/components/CameraTest'
import { CameraFollower } from '@/lib/camera'
import { Follower } from '@/lib/follow'
import { pageHtml, paginate, words, type Laid } from '@/lib/paginate'
import type { SetSettings, Settings } from '@/lib/settings'
import type { Step } from '@/lib/solat'
import type { T } from '@/lib/i18n'

const LAST = 9999 // "the last page", before the pages are counted

const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
interface Slide { key: number; html: string; role: 'in' | 'out' | ''; dir: 'fwd' | 'bwd' }
/** The page on screen, plus the one that is sliding away. A new page comes from the right, an earlier one from the left. */
function useSlides(order: number, html: string): Slide[] {
  const cur = useRef<{ order: number; html: string; key: number }>(null)
  const [out, setOut] = useState<Slide | null>(null)
  const [dir, setDir] = useState<'fwd' | 'bwd' | null>(null)
  const [key, setKey] = useState(0)
  useLayoutEffect(() => {
    const was = cur.current
    if (!html) return
    if (was && was.order !== order) {
      const d = order > was.order ? 'fwd' : 'bwd'
      setOut({ key: was.key, html: was.html, role: 'out', dir: d }); setDir(d); setKey(was.key + 1)
      cur.current = { order, html, key: was.key + 1 }
    } else cur.current = { order, html, key: was?.key ?? 0 }
  }, [order, html])
  useEffect(() => { if (!out) return; const id = setTimeout(() => setOut(null), 300); return () => clearTimeout(id) }, [out])
  const now: Slide = { key, html, role: dir ? 'in' : '', dir: dir ?? 'fwd' }
  return out ? [out, now] : [now]
}

export function PrayerScreen({ steps, at0, s, set, t, onEnd }: { steps: Step[]; at0: RefObject<{ i: number; p: number }>; s: Settings; set: SetSettings; t: T; onEnd: () => void }) {
  const [at, setAt] = useState(at0.current)
  useEffect(() => { at0.current = at }, [at, at0])
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [laid, setLaid] = useState<Laid | null>(null)
  const [counts, setCounts] = useState<number[] | null>(null)
  const [warn, setWarn] = useState('')
  const [eye, setEye] = useState({ text: '', on: false })
  const [pointer, setPointer] = useState(true) // hides the resting mouse pointer, nothing else
  const [menu, setMenu] = useState(false)
  const text = useRef<HTMLDivElement>(null), probe = useRef<HTMLDivElement>(null), main = useRef<HTMLElement>(null), hide = useRef(0), menuButton = useRef<HTMLButtonElement>(null), panel = useRef<HTMLElement>(null)
  const step = steps[at.i], N = steps[steps.length - 1].r
  const opts = useMemo(() => ({ translit: s.translit, meaning: s.meaning, scale: s.scale }), [s.translit, s.meaning, s.scale])

  /* pages */
  useEffect(() => { const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(text.current!); return () => ro.disconnect() }, [])
  useLayoutEffect(() => {
    if (!box.w) return
    const next = paginate(step, text.current!, probe.current!, opts)
    setLaid((old) => {
      // Same reading at a new size: stay at the ayah that was being read.
      if (old?.step === step) setAt((a) => {
        const n = old.pages[Math.min(a.p, old.pages.length - 1)]?.[0]?.n
        const k = n ? next.pages.findIndex((p) => p?.some((u) => (u.n ?? 0) >= n)) : a.p
        return { ...a, p: Math.max(0, Math.min(k, next.pages.length - 1)) }
      })
      return next
    })
  }, [step, box, opts])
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
  const go = useCallback((i: number, page = 0) => { setWarn(''); setMenu(false); setAt({ i: Math.max(0, Math.min(steps.length - 1, i)), p: page }) }, [steps])
  const order = at.i * 10000 + p, html = step.units ? (page ? pageHtml(page, ready!.size, step, opts) : '') : `<div class="title">${esc(step.name)}</div><p>${esc(step.sub)}</p>`
  const slides = useSlides(order, html)
  const next = useCallback(() => { if (step.done) onEnd(); else if (p < count - 1) setAt({ i: at.i, p: p + 1 }); else go(at.i + 1) }, [step, p, count, at.i, go, onEnd])
  const back = useCallback(() => { if (p > 0) setAt({ i: at.i, p: p - 1 }); else if (at.i > 0) go(at.i - 1, LAST) }, [p, at.i, go])
  const showPointer = useCallback(() => { setPointer(true); clearTimeout(hide.current); hide.current = window.setTimeout(() => setPointer(false), 3000) }, [])
  useEffect(() => { showPointer(); return () => clearTimeout(hide.current) }, [showPointer])

  useEffect(() => { if (menu) panel.current?.querySelector('button')?.focus() }, [menu])
  const closeMenu = useCallback(() => { setMenu(false); menuButton.current?.focus() }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const onButton = (document.activeElement as HTMLElement | null)?.matches?.('button:focus-visible')
      if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || ([' ', 'Enter'].includes(e.key) && !onButton)) { e.preventDefault(); next() }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back() }
      else if (e.key === 'Escape') { if (menu) closeMenu(); else onEnd() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [next, back, onEnd, menu, closeMenu])

  const click = (e: MouseEvent) => {
    const on = e.target as Element, touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch'
    if (on.closest('button')) return
    if (menu) { setMenu(false); return }
    if (touch && on.closest('#info')) return // a finger that just missed a button
    if (s.bigButtons) return // with large buttons, a stray click moves nothing
    const r = main.current!.getBoundingClientRect(), y = (e.clientY - r.top) / r.height
    const x = s.rot === 90 ? y : s.rot === 270 ? 1 - y : (e.clientX - r.left) / r.width
    if (touch && x < .22) back(); else next()
  }

  /* Time turns pages only while the body keeps its position. It never moves on to the next position. */
  const timed = s.timed && !(step.after && step.times) && !!ready && !step.start && !step.done && (p < count - 1 || steps[at.i + 1]?.cls === step.cls)
  const nextRef = useRef(next); nextRef.current = next
  // A repeated tasbih counts itself, one every second and a half. With the timer off, only the number of times shows.
  const counting = s.timed && !!step.after && !!step.times && !!ready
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
  const now = useRef({ i: 0, rot: s.rot }); now.current = { i: at.i, rot: s.rot }
  useEffect(() => {
    if (!s.camera) return
    const f = new Follower()
    const cam = new CameraFollower(() => now.current.rot, (c) => setEye({ text: cameraText(c, t), on: false }), (r) => {
      const { i } = now.current, st = steps[i], text = t(!r.ready ? 'f_still' : st.start ? 'f_hands' : r.seen || r.state === 'down' ? 'f_on' : 'f_lost')
      setEye((e) => (e.text === text && e.on === r.ready ? e : { text, on: r.ready }))
      const m = f.next(steps, i, r, performance.now())
      if (m.go !== undefined) { now.current.i = m.go; go(m.go) }
      if (m.warn !== undefined) setWarn(!m.warn ? '' : 'stand' in m.warn ? t('warnStand', { r: m.warn.stand, n: N }) : t('warnSit', { s: m.warn.sit }))
    })
    cam.start()
    return () => cam.stop()
  }, [s.camera, steps, t, go, N])

  /* keep the screen awake, where the browser allows it */
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, off = false
    const ask = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { if (off) l.release(); else lock = l }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask)
    return () => { off = true; document.removeEventListener('visibilitychange', ask); lock?.release() }
  }, [])

  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}) }
  return (
    <div id="pray" onClick={click} onContextMenu={(e) => { e.preventDefault(); if ((e.nativeEvent as globalThis.PointerEvent).pointerType !== 'touch') back() }}
      onPointerMove={(e: PointerEvent) => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) showPointer() }}>
      <div id="stage" data-rot={s.rot} data-step={at.i} data-page={p} data-pages={count} className={pointer || s.bigButtons ? 'show' : ''} style={{ '--k': s.scale } as React.CSSProperties}>
        <p className="sr-only" role="status">{`${t('rakaatN', { n: step.r })} ${t('ofN', { n: N })}. ${step.name}, ${step.sub}.${slide ? ` ${t('page', { a: slide, b: total! })}.` : ''}`}</p>
        <div id="deck">
          <aside id="info" aria-label={t('rakaat')}>
            <div id="count" className="card" dir="ltr" role="group" aria-label={`${t('rakaatN', { n: step.r })} ${t('ofN', { n: N })}`}><span id="big">{step.r}<small>/{N}</small></span>
              <button id="menu" ref={menuButton} aria-label={t('menu')} title={t('menu')} aria-expanded={menu} aria-controls="tools" onClick={() => setMenu(!menu)}><MenuIcon aria-hidden="true" /></button>
              <div><div>{t('rakaat')}</div><div id="dots">{Array.from({ length: N }, (_, k) => <i key={k} className={step.done || k + 1 < step.r ? 'on' : k + 1 === step.r ? 'now' : ''} />)}</div></div></div>
            <div id="pos" className="card">
              <Figure pose={step.pose} color="var(--pg-ink)" edge="var(--pg-card)" />
              <div><h1 tabIndex={-1}>{step.name}</h1><span>{step.sub}</span>
                <p id="say">{step.units && step.move ? <>{t('asMove')} <em lang="ar-Latn">Allāhu akbar</em>{step.times && <> · <em>{t('times', { n: step.times })}</em></>}</> : step.times ? <em className="tabular-nums">{counting ? <bdi dir="ltr">{Math.min(said, step.times)} / {step.times}</bdi> : t('times', { n: step.times })}</em> : null}</p>
              </div>
            </div>
            <div id="foot" className="card">
              <div id="pager" dir="ltr">
                {!s.bigButtons && <button aria-label={t('back')} title={t('back')} onClick={back}><ChevronLeftIcon aria-hidden="true" /></button>}
                <span id="slide" className="tabular-nums" aria-label={slide ? t('page', { a: slide, b: total! }) : undefined}>{slide ? `${slide} / ${total}` : ''}</span>
                {!s.bigButtons && <button aria-label={t('next')} title={t('next')} onClick={next}><ChevronRightIcon aria-hidden="true" /></button>}
              </div>
              {s.camera && <span id="eye" className={eye.on ? 'on' : ''}>{eye.text}</span>}
              <ScaleButtons scale={s.scale} set={set} t={t} />
            </div>
          </aside>
          <main id="main" ref={main}>
            <div id="text" ref={text}>{slides.map((x) => <div key={x.key} className={`slide ${x.role} ${x.dir}`} aria-hidden={x.role === 'out'} dangerouslySetInnerHTML={{ __html: x.html }} />)}</div>
            <div id="probe" ref={probe} aria-hidden="true" />
          </main>
          {menu && <nav id="tools" ref={panel} aria-label={t('menu')}>
            <button onClick={() => set((o) => ({ look: ({ light: 'dark', dark: 'pure', pure: 'light' } as const)[o.look] }))}>{t('colours')}</button>
            <button onClick={() => set((o) => ({ rot: ({ 0: 90, 90: 270, 270: 0 } as const)[o.rot] }))}>{t('turnScreen')}</button>
            <button onClick={() => { full(); setMenu(false) }}>{t('fullScreen')}</button>
            <button onClick={onEnd}>{t('end')}</button>
            <button onClick={closeMenu}><XIcon aria-hidden="true" />{t('close')}</button>
          </nav>}
          {s.bigButtons && <nav id="nav" aria-label={t('moves')}><button onClick={back}>{t('back')}</button><button className="go" onClick={next}>{step.done ? t('end') : t('next')}</button><button onClick={onEnd}>{t('end')}</button></nav>}
        </div>
        {warn && <div id="warn" role="alert">{warn}</div>}
      </div>
    </div>
  )
}
