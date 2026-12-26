import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Planner } from '@/components/Planner'
import { Home } from '@/components/Home'
import { PrayerScreen } from '@/components/PrayerScreen'
import { useDwell } from '@/lib/dwell'
import { isRtl, menuLang, translator } from '@/lib/i18n'
import { planOf, remember, useSettings } from '@/lib/settings'
import { buildSteps, type Step } from '@/lib/solat'

export default function App() {
  const [s, set] = useSettings()
  const [steps, setSteps] = useState<Step[] | null>(null)
  const [page, setPage] = useState<'home' | 'plan'>('home')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const lang = menuLang(s.lang), t = useMemo(() => translator(lang), [lang])

  useEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = isRtl(lang) ? 'rtl' : 'ltr'; h.dataset.look = s.look
    h.toggleAttribute('data-contrast', s.contrast); h.toggleAttribute('data-dwell', s.dwell)
    h.style.fontSize = steps ? '' : 16 * s.scale + 'px'
  }, [lang, s.look, s.contrast, s.dwell, s.scale, steps])

  // A new page is announced: its title changes and its heading takes the focus.
  const view = steps ? 'pray' : page, last = useRef(view)
  useEffect(() => {
    document.title = view === 'home' ? 'Solat Director' : `${t(view === 'pray' ? s.solat : 'plan')} · Solat Director`
    if (last.current !== view) document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    last.current = view
  }, [view, t, s.solat])
  useDwell(s.dwell)
  useEffect(() => { scrollTo(0, 0) }, [page]) // braces matter: scrollTo now returns a promise in Chrome

  const begin = async () => {
    setBusy(true); setFailed(false)
    document.documentElement.requestFullscreen?.().catch(() => {})
    try {
      const [built] = await Promise.all([
        buildSteps({ solat: s.solat, plan: planOf(s), show: s.show, lang: s.lang, meaning: s.meaning, after: s.after, t }),
        // Pages are measured with the real fonts, but a missing font never blocks the solat.
        Promise.race([Promise.all(['40px "Amiri Quran"', '40px Amiri'].map((f) => document.fonts.load(f, 'بسم الله'))), new Promise((r) => setTimeout(r, 4000))]).catch(() => {}),
      ])
      set(remember); setSteps(built); setPage('home')
    } catch { setFailed(true); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
    setBusy(false)
  }
  const end = useCallback(() => { setSteps(null); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }, [])
  if (steps) return <PrayerScreen steps={steps} s={s} set={set} t={t} onEnd={end} />
  if (page === 'plan') return <Planner s={s} set={set} t={t} onBegin={begin} onHome={() => setPage('home')} busy={busy} failed={failed} />
  return <Home s={s} set={set} t={t} onPlan={() => setPage('plan')} />
}
