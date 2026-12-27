import { useState } from 'react'
import { PlusIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Body } from '@/components/Figure'
import { BottomBar, useUndo } from '@/components/BottomBar'
import { LanguagePicker } from '@/components/LanguagePicker'
import hadith from '@/data/hadith.json'
import { cn } from '@/lib/utils'
import { pickLabel, planName, SOLAT, surahOf, type Plan } from '@/lib/solat'
import { newPlan, recentPlan, removePreset, savePreset, type SetSettings, type Settings } from '@/lib/settings'
import { NewSolat } from '@/components/NewSolat'
import { About, BuiltBy } from '@/components/About'
import { SolatTimes } from '@/components/SolatTimes'
import { useInstall } from '@/lib/install'
import { menuLang, type T } from '@/lib/i18n'

const IN = 'mx-auto w-full max-w-[1240px] px-[max(16px,4vw)]'

/** A solat that can be opened again, with its surahs. */
function Card({ plan, note, label, kind, onOpen, onRemove, t }: { plan: Plan; note: string; label: string; kind: string; onOpen: () => void; onRemove: () => void; t: T }) {
  return (
    <div className="relative">
      <button data-card={kind} onClick={onOpen} className="block h-full w-full cursor-pointer rounded-md bg-slide p-4 text-start outline-none hover:brightness-150 focus-visible:ring-[3px] focus-visible:ring-ring">
        <span dir="auto" className="block pe-10 text-lg font-bold wrap-anywhere">{planName(plan, t)}</span><span className="block text-sm text-white/80">{note}</span>
        <span className="mt-2 grid gap-0.5">{plan.rows.slice(0, plan.r).map((r, i) => r.length > 0 && <span key={i} className="flex items-center justify-between gap-3"><span dir="ltr" className="text-sm">{i + 1}. {r.map(pickLabel).join(', ')}</span><span lang="ar" className="shrink-0 font-quran text-xl leading-loose">{r.map((p) => surahOf(p.s).ar).join('، ')}</span></span>)}</span>
      </button>
      <Button variant="ghost" size="icon" className="absolute end-0 top-0" aria-label={t('remove', { s: label })} onClick={onRemove}><XIcon /></Button>
    </div>
  )
}
const CARDS = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3'

export function Home({ s, set, t, onPlan, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onPlan: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [undo, setUndo] = useUndo()
  const [next, setNext] = useState(''), [about, setAbout] = useState(false), [adding, setAdding] = useState(false), install = useInstall()
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const h = hadith[day % hadith.length], means = h.mean as Record<string, string>
  const lang = means[s.lang] ? s.lang : s.lang.startsWith('zh') ? 'zh' : 'en'
  const when = (at: number) => { try { return new Intl.DateTimeFormat(s.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(at) } catch { return new Date(at).toLocaleString() } }
  return (
    <main className="flex min-h-full flex-col">
      <section className="relative overflow-hidden border-b-4 border-white bg-[linear-gradient(var(--sky-top),var(--sky)_70%,var(--sky-low))]">
        <div className={IN}>
          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-6 pb-8">
            <h1 tabIndex={-1} dir="ltr" className="text-[clamp(1.9rem,4.6vw,2.9rem)] leading-tight font-bold">Solat Director</h1>
            <div className="w-64"><LanguagePicker value={s.lang} onChange={(l) => set({ lang: l })} t={t} /></div>
          </header>
          {unfinished && <Button id="resume" variant="secondary" size="lg" className="mb-8 h-auto" onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          <div className="grid items-end gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(180px,30%)]">
            <figure className="m-0 pb-9">
              <blockquote className="m-0">
                <p lang="ar" dir="rtl" className="font-[Amiri] text-[clamp(1.6rem,3.6vw,2.7rem)] leading-[1.85]">{h.ar}</p>
                <p lang={lang} className="mt-4 max-w-[62ch] text-lg leading-relaxed">{means[lang]}</p>
              </blockquote>
              <figcaption className="mt-3 text-sm text-white/90">{h.src}{lang !== 'en' && ` · ${t('aiMeaning')}`}</figcaption>
            </figure>
            <svg viewBox="8 62 100 52" className="block w-full max-md:hidden" aria-hidden="true"><Body pose="sujud" /></svg>
          </div>
          <SolatTimes onNext={setNext} s={s} set={set} t={t} lang={menuLang(s.lang)} />
        </div>
      </section>

      <section className="flex-1 bg-[linear-gradient(var(--earth-top),var(--earth)_60%)] pt-8 pb-10">
        <div className={IN}>
          <h2 className="mb-3.5 text-xl font-bold">{t('plan')}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(max(8.5rem,22%),1fr))] gap-2">
            {SOLAT.map((x) => <Button key={x.id} data-solat={x.id} aria-current={x.id === next || undefined} className={cn('min-h-18 flex-col gap-0 text-lg', x.id !== next && 'bg-slide text-white hover:bg-slide hover:brightness-150')} onClick={() => { set({ solat: x.id, preset: '' }); onPlan() }}>{t(x.id)}<span className="text-sm font-normal">{x.r} {t('rakaat')}</span></Button>)}
          </div>
          <h2 className="mt-10 mb-3.5 text-xl font-bold">{t('mine')}</h2>
          {!s.presets.length && <p className="mb-3.5 max-w-[60ch] leading-relaxed">{t('noMine')}</p>}
          <div className={CARDS}>
            {s.presets.map((p) => <Card key={p.id} kind="preset" plan={p} note={`${p.r} ${t('rakaat')}`} label={p.name} t={t} onOpen={() => { set({ preset: p.id }); onPlan() }}
              onRemove={() => { const { presets, recent } = s; set((o) => removePreset(o, p.id)); setUndo(() => set({ presets, recent })) }} />)}
          </div>
          <Button id="custom" variant="outline" className={s.presets.length ? 'mt-3' : ''} onClick={() => setAdding(true)}><PlusIcon aria-hidden="true" />{t('custom')}</Button>
          <h2 className="mt-10 mb-3.5 text-xl font-bold">{t('recent')}</h2>
          {!s.recent.length && <p className="max-w-[60ch] leading-relaxed">{t('noRecent')}</p>}
          <div className={CARDS}>
            {s.recent.map((x) => {
              const plan = recentPlan(s, x)
              return plan && <Card key={x.at} kind="recent" plan={plan} note={when(x.at)} label={`${planName(plan, t)}, ${when(x.at)}`} t={t}
                onOpen={() => { set((o) => ('preset' in x ? { preset: x.preset } : { solat: x.solat, preset: '', plans: { ...o.plans, [x.solat]: x.plan } })); onPlan() }}
                onRemove={() => { const was = s.recent; set((o) => ({ recent: o.recent.filter((y) => y.at !== x.at) })); setUndo(() => set({ recent: was })) }} />
            })}
          </div>
        </div>
      </section>
      <footer className="bg-[var(--earth)] pb-28">
        <div className={`${IN} flex flex-wrap items-center gap-x-6 gap-y-2`}>
          {install && <Button id="install" variant="secondary" onClick={install}>{t('install')}</Button>}
          <Button id="about" variant="ghost" className="-ms-3 px-3 underline underline-offset-4" onClick={() => setAbout(true)}>{t('behind')}</Button>
          <span><BuiltBy t={t} /></span>
        </div>
      </footer>
      {adding && <NewSolat title={t('custom')} rakaat t={t} onClose={() => setAdding(false)} onSave={(name, r) => {
        set((o) => savePreset(o, newPlan(name, r)))
        addEventListener('popstate', onPlan, { once: true }) // the closing dialog steps back in the browser's history first
        setAdding(false)
      }} />}
      {about && <About t={t} onClose={() => setAbout(false)} />}
      <BottomBar scale={s.scale} set={set} t={t} undo={undo} onUndone={() => setUndo(null)} />
    </main>
  )
}
