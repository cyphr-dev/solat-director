import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Planner } from '@/components/Planner'
import { Home } from '@/components/Home'
import { PrayerScreen } from '@/components/PrayerScreen'
import { useDwell } from '@/lib/dwell'
import { isRtl, menuLang, translator } from '@/lib/i18n'
import { planOf, remember, useSettings } from '@/lib/settings'
import { useSky } from '@/lib/sky'
import { buildSteps, planName, type Step } from '@/lib/solat'

/* The browser's own Back button moves through the app: home, planner, solat. `d` counts the pages below this one. */
type View = 'home' | 'plan' | 'pray'
const here = () => (history.state ?? {}) as { v?: View; d?: number }
const open = (v: View) => history.pushState({ v, d: (here().d ?? 0) + 1 }, '')

export default function App() {
  const [s, set] = useSettings()
  const [steps, setSteps] = useState<Step[] | null>(null)
  const [view, setView] = useState<View>(() => (here().v === 'plan' ? 'plan' : 'home'))
  const at = useRef({ i: 0, p: 0 }), begun = useRef('') // where the solat is, kept so that one ended by mistake can go on
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const lang = menuLang(s.lang), t = useMemo(() => translator(lang), [lang]), sky = useSky(s, view !== 'home')

  useLayoutEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = isRtl(lang) ? 'rtl' : 'ltr'; h.dataset.look = s.look; h.dataset.sky = sky
    h.toggleAttribute('data-contrast', s.contrast); h.toggleAttribute('data-dwell', s.dwell)
    h.style.fontSize = view === 'pray' ? '' : 16 * s.scale + 'px'
  }, [lang, s.look, s.contrast, s.dwell, s.scale, view, sky])

  // A new page is announced: its title changes and its heading takes the focus.
  const last = useRef(view)
  useEffect(() => {
    document.title = view === 'home' ? 'Solat Director' : `${view === 'pray' ? begun.current : t('plan')} · Solat Director`
    if (last.current !== view) document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    last.current = view
  }, [view, t])
  useDwell(s.dwell)
  useEffect(() => { scrollTo(0, 0) }, [view]) // braces matter: scrollTo now returns a promise in Chrome

  const show = (v: View) => { open(v); setView(v) }
  const built = useRef(false); built.current = !!steps
  useEffect(() => {
    history.scrollRestoration = 'manual' // every page opens at its top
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
    } catch { setFailed(true); scrollTo(0, 0); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
    setBusy(false)
  }
  const end = useCallback(() => history.go(-(here().d ?? 1)), []) // all the way home
  if (view === 'pray' && steps) return <PrayerScreen steps={steps} at0={at} s={s} set={set} t={t} onEnd={end} />
  if (view === 'plan') return <Planner s={s} set={set} t={t} onBegin={begin} onHome={end} busy={busy} failed={failed} />
  const stop = steps?.[at.current.i], unfinished = stop && at.current.i > 0 && !stop.done && !stop.after
  return <Home s={s} set={set} t={t} onPlan={() => show('plan')} unfinished={unfinished ? { name: begun.current, r: stop.r } : null} onResume={() => { document.documentElement.requestFullscreen?.().catch(() => {}); show('pray') }} />
}
