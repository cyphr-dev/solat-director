import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Planner } from '@/components/Planner'
import { Home } from '@/components/Home'
import { Choose, type ChoosePart } from '@/components/Choose'
import { PrayerScreen } from '@/components/PrayerScreen'
import { useDpad } from '@/lib/dpad'
import { useDwell } from '@/lib/dwell'
import { isRtl, menuLang, translator } from '@/lib/i18n'
import { planOf, remember, useLook, useSettings } from '@/lib/settings'
import { useSky } from '@/lib/sky'
import { buildSteps, planName, type Step } from '@/lib/solat'

/* The browser's own Back button moves through the app: home, choosing a solat, its plan, solat. `d` counts the pages below this one. */
type View = 'home' | 'choose' | 'plan' | 'pray'
const here = () => (history.state ?? {}) as { v?: View; d?: number }
const open = (v: View) => history.pushState({ v, d: (here().d ?? 0) + 1 }, '')

/** Everything outside the solat is sized in rem, and picks its layout by how many rem the display has. On a small display the text stops
    growing at the size where the buttons would no longer fit. The solat screen has no such limit: it adds pages. */
function sizeText(scale: number) {
  const h = document.documentElement, px = scale ? Math.min(16 * scale, innerHeight / 22, innerWidth / 15) : 16
  h.style.fontSize = px + 'px'
  h.toggleAttribute('data-wide', innerWidth / px >= 40); h.toggleAttribute('data-tall', innerHeight / px >= 40); h.toggleAttribute('data-short', innerHeight / px < 28)
}

export default function App() {
  const [s, set] = useSettings()
  const [steps, setSteps] = useState<Step[] | null>(null)
  const [view, setView] = useState<View>(() => { const v = here().v; return v === 'plan' || v === 'choose' ? v : 'home' })
  const at = useRef({ i: 0, p: 0 }), begun = useRef('') // where the solat is, kept so that one ended by mistake can go on
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const lang = menuLang(s.lang), t = useMemo(() => translator(lang), [lang]), look = useLook(s.look), sky = useSky(s, view === 'plan' || view === 'pray'), [part, setPart] = useState<ChoosePart>('usual')

  useLayoutEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = isRtl(lang) ? 'rtl' : 'ltr'; h.dataset.look = look; h.dataset.sky = sky
    h.toggleAttribute('data-contrast', s.contrast); h.toggleAttribute('data-dwell', s.dwell)
  }, [lang, look, s.contrast, s.dwell, sky])
  const [, resized] = useState(0)
  useEffect(() => { const f = () => resized((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  sizeText(view === 'pray' ? 0 : s.scale) // before the page is drawn, because its parts are fitted to this size

  // A new page is announced: its title changes and its heading takes the focus.
  const last = useRef(view)
  useEffect(() => {
    document.title = view === 'home' ? 'Solat Director' : `${view === 'pray' ? begun.current : view === 'choose' ? t('choose') : t('plan')} · Solat Director`
    if (last.current !== view) document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    last.current = view
  }, [view, t])
  useDwell(s.dwell)
  useDpad(view)

  const show = (v: View) => { open(v); setView(v) }
  const built = useRef(false); built.current = !!steps
  useEffect(() => {
    if (here().v === 'pray') history.replaceState(null, '') // reloaded during a solat: its pages are gone
    const moved = () => { const v = here().v ?? 'home'; setView(v === 'pray' && !built.current ? 'plan' : v) }
    addEventListener('popstate', moved)
    return () => removeEventListener('popstate', moved)
  }, [])
  useEffect(() => { if (view !== 'pray' && document.fullscreenElement) document.exitFullscreen().catch(() => {}) }, [view])

  const begin = async () => {
    const plan = planOf(s)
    setBusy(true); setFailed(false)
    document.documentElement.requestFullscreen?.().catch(() => {})
    try {
      const [made] = await Promise.all([
        buildSteps({ plan, lang: s.lang, meaning: s.meaning, t }),
        // Pages are measured with the real fonts, but a missing font never blocks the solat.
        Promise.race([Promise.all(['40px "Amiri Quran"', '40px Amiri'].map((f) => document.fonts.load(f, 'بسم الله'))), new Promise((r) => setTimeout(r, 4000))]).catch(() => {}),
      ])
      set(remember); at.current = { i: 0, p: 0 }; begun.current = planName(plan, t); setSteps(made); show('pray')
    } catch { setFailed(true); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
    setBusy(false)
  }
  const end = useCallback(() => history.go(-(here().d ?? 1) - (history.state?.dialog ?? 0)), []) // all the way home
  if (view === 'pray' && steps) return <PrayerScreen steps={steps} at0={at} s={s} set={set} t={t} onEnd={end} />
  const back = () => history.back()
  if (view === 'plan') return <Planner s={s} set={set} t={t} onBegin={begin} onBack={back} busy={busy} failed={failed} />
  if (view === 'choose') return <Choose s={s} set={set} t={t} start={part} onPart={setPart} onPlan={() => show('plan')} onBack={back} />
  const stop = steps?.[at.current.i], unfinished = stop && at.current.i > 0 && !stop.done && !(stop.after && stop.set === stop.sets)
  return <Home s={s} set={set} t={t} sky={sky} onStart={() => { setPart('usual'); show('choose') }} unfinished={unfinished ? { name: begun.current + (stop.sets > 1 ? `, ${t('solatN', { n: stop.set })}` : ''), r: stop.r } : null} onResume={() => { document.documentElement.requestFullscreen?.().catch(() => {}); show('pray') }} />
}
