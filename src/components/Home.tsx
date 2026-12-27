import { useMemo, useState } from 'react'
import { MapPinIcon, PlusIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Hall, SolatDoor } from '@/components/Hall'
import { ScaleButtons } from '@/components/ScaleButtons'
import { BottomBar, useGone, useUndo } from '@/components/BottomBar'
import { LanguagePicker } from '@/components/LanguagePicker'
import hadith from '@/data/hadith.json'
import { cn } from '@/lib/utils'
import { pickLabel, planName, SOLAT, surahOf, type Plan, type SolatId } from '@/lib/solat'
import { newPlan, recentPlan, removePreset, savePreset, type SetSettings, type Settings } from '@/lib/settings'
import { NewSolat } from '@/components/NewSolat'
import { About, BuiltBy } from '@/components/About'
import { PlaceDialog, SolatTimes, useTimes } from '@/components/SolatTimes'
import { TODAY } from '@/lib/sky'
import { useInstall } from '@/lib/install'
import { menuLang, type T } from '@/lib/i18n'

const IN = 'mx-auto w-full max-w-[calc(1240px+8vw)] px-[max(16px,4vw)]'

/** A solat that can be opened again, with its surahs. */
function Card({ plan, note, label, kind, onOpen, onRemove, t }: { plan: Plan; note: string; label: string; kind: string; onOpen: () => void; onRemove: () => void; t: T }) {
  return (
    <div className="relative">
      <button data-card={kind} onClick={onOpen} className="block h-full w-full cursor-pointer rounded-[14px] border border-line bg-card px-5 py-4 text-start outline-none hover:border-soft focus-visible:ring-[3px] focus-visible:ring-ring">
        <span dir="auto" className="block pe-10 text-lg font-bold wrap-anywhere">{planName(plan, t)}</span><span className="block text-sm text-soft">{note}</span>
        <span className="mt-2 grid gap-0.5">{plan.rows.slice(0, plan.r).map((r, i) => r.length > 0 && <span key={i} className="flex flex-wrap items-center justify-between gap-x-3"><span dir="ltr" className="text-sm">{i + 1}. {r.map(pickLabel).join(', ')}</span><span lang="ar" className="ms-auto font-quran text-xl leading-loose">{r.map((p) => surahOf(p.s).ar).join('، ')}</span></span>)}</span>
      </button>
      <Button variant="ghost" size="icon" className="absolute end-0 top-0" aria-label={t('remove', { s: label })} onClick={onRemove}><XIcon /></Button>
    </div>
  )
}
const CARDS = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3.5'
const H2 = 'mb-4 font-title text-3xl leading-tight font-bold'

/** The way in to one of the five daily solat, under its own sky. */
function Door({ id, ar, r, next, onOpen, t }: { id: SolatId; ar: string; r: number; next: boolean; onOpen: () => void; t: T }) {
  return (
    <button data-solat={id} data-sky={id} aria-current={next || undefined} onClick={onOpen} className={cn('group relative isolate flex min-h-46 flex-[1_1_max(28%,5.2rem)] sm:flex-[1_1_max(15%,7rem)] cursor-pointer flex-col items-center px-1 pb-2.5 text-white outline-none sm:min-h-[20.5rem] sm:pb-4', next && '[--door:var(--cue)] [--door-w:5]')}>
      <SolatDoor id={id} />
      <span lang="ar" aria-hidden="true" className={cn('on-sky absolute font-title text-2xl sm:text-[2.5rem]', id === 'maghrib' ? 'top-[20%]' : id === 'isyak' ? 'top-[30%]' : 'top-[26%] sm:top-[31%]')}>{ar}</span>
      {next && <span className="absolute top-[68%] -translate-y-[125%] rounded-full bg-primary px-3 py-0.5 text-sm font-bold sm:-translate-y-1/2">{t('next')}</span>}
      <span className="mt-auto pt-3 text-base leading-snug font-bold sm:text-xl">{t(id)}</span><span className="text-sm">{r} {t('rakaat')}</span>
    </button>
  )
}

export function Home({ s, set, t, onPlan, unfinished, onResume }: { s: Settings; set: SetSettings; t: T; onPlan: () => void; unfinished: { name: string; r: number } | null; onResume: () => void }) {
  const [undo, setUndo] = useUndo()
  const [about, setAbout] = useState(false), [adding, setAdding] = useState(false), [placing, setPlacing] = useState(false), install = useInstall()
  const [size, scaleGone] = useGone<HTMLDivElement>(), times = useTimes(s, set), next = times.got?.next.id
  const plan = (solat: SolatId) => { set({ solat, preset: '' }); onPlan() }
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5) // one hadith a day, changing at local midnight
  const h = hadith[day % hadith.length], means = h.mean as Record<string, string>
  const lang = means[s.lang] ? s.lang : s.lang.startsWith('zh') ? 'zh' : 'en'
  const when = (at: number) => { try { return new Intl.DateTimeFormat(s.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(at) } catch { return new Date(at).toLocaleString() } }
  const long = h.ar.length
  const verse = useMemo(() => <>
    <p lang="ar" dir="rtl" className={cn('on-sky font-[Amiri] leading-[1.7] text-balance', long < 45 ? 'text-[clamp(2.9rem,6.4vw,5.75rem)]' : long < 130 ? 'text-[clamp(1.8rem,3.75vw,3.4rem)]' : 'text-[clamp(1.25rem,2.2vw,2rem)]')}>{h.ar}</p>
    <p lang={lang} className={cn('on-sky mt-1.5 font-title leading-snug text-balance sm:mt-2.5', long < 45 ? 'text-[clamp(1.3rem,2.1vw,1.9rem)]' : long < 130 ? 'text-[clamp(1.1rem,1.7vw,1.5rem)]' : 'text-[clamp(1rem,1.35vw,1.2rem)]')}>{means[lang]}</p>
    <p className="on-sky mt-2 text-sm">{h.src}{lang !== 'en' && ` · ${t('aiMeaning')}`}</p>
  </>, [h, lang, long, means, t])
  return (
    <main className="flex min-h-full flex-col">
      <Hall masjid={TODAY} className="min-h-[min(100svh,62rem)] border-b border-line" room="min-h-[clamp(6.5rem,16vh,15rem)] sm:min-h-[clamp(6rem,22vh,15rem)]"
        header={<header className={cn(IN, 'flex max-w-none flex-wrap items-center justify-between gap-x-4 pt-3 sm:pt-6')}>
          <h1 tabIndex={-1} dir="ltr" className="text-xl font-bold sm:text-[1.75rem]">Solat Director</h1>
          <div className="flex flex-wrap items-center gap-x-1 sm:gap-x-4">
            <Button id="place" variant="ghost" className="px-2.5" aria-label={`${t('place')}: ${s.place?.name ?? ''}`} onClick={() => setPlacing(true)}><MapPinIcon aria-hidden="true" /><span className={cn(s.place && 'max-sm:hidden')}>{s.place?.name ?? t('setPlace')}</span></Button>
            <LanguagePicker plain value={s.lang} onChange={(l) => set({ lang: l })} t={t} />
            <div ref={size} className="rounded-[10px] border border-line bg-background max-sm:hidden"><ScaleButtons scale={s.scale} set={set} t={t} /></div>
          </div>
        </header>}
        sky={verse}
        floor={<div className={cn(IN, 'grid gap-4 pt-3 pb-20 sm:pb-7')}>
          <p className="text-center text-sm">{TODAY.name}</p>
          {unfinished && <Button id="resume" variant="secondary" size="lg" className="h-auto justify-self-start" onClick={onResume}>{t('resume', { s: `${unfinished.name}, ${t('rakaatN', { n: unfinished.r })}` })}</Button>}
          <SolatTimes s={s} t={t} lang={menuLang(s.lang)} times={times} onPlan={plan} />
        </div>} />

      <section className={cn(IN, 'flex-1 pt-9 pb-10 sm:pt-14')}>
        <h2 className={H2}>{t('plan')}</h2>
        <div className="flex flex-wrap gap-2.5 sm:gap-5">
          {SOLAT.map((x) => x.ar && <Door key={x.id} id={x.id} ar={x.ar} r={x.r} next={x.id === next} onOpen={() => plan(x.id)} t={t} />)}
        </div>
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(max(28%,5.2rem),1fr))] gap-2.5 sm:mt-5 sm:gap-5 lg:grid-cols-[repeat(3,1fr)_1.6fr]">
          {SOLAT.map((x) => !x.ar && <button key={x.id} data-solat={x.id} onClick={() => plan(x.id)} className="min-h-18 cursor-pointer rounded-xl border border-line bg-card px-1 outline-none hover:border-soft focus-visible:ring-[3px] focus-visible:ring-ring"><span className="block font-bold wrap-anywhere hyphens-auto sm:text-lg">{t(x.id)}</span><span className="text-sm">{x.r} {t('rakaat')}</span></button>)}
          <Button id="custom" variant="outline" className="min-h-15 rounded-xl font-bold max-lg:col-span-full" onClick={() => setAdding(true)}><PlusIcon aria-hidden="true" />{t('custom')}</Button>
        </div>
        <div className="mt-10 grid gap-x-10 gap-y-9 sm:mt-14 lg:grid-cols-2">
          <div><h2 className={H2}>{t('mine')}</h2>
            {!s.presets.length && <p className="max-w-[60ch] leading-relaxed">{t('noMine')}</p>}
            <div className={CARDS}>
            {s.presets.map((p) => <Card key={p.id} kind="preset" plan={p} note={`${p.r} ${t('rakaat')}`} label={p.name} t={t} onOpen={() => { set({ preset: p.id }); onPlan() }}
              onRemove={() => { const { presets, recent } = s; set((o) => removePreset(o, p.id)); setUndo(() => set({ presets, recent })) }} />)}
            </div>
          </div>
          <div><h2 className={H2}>{t('recent')}</h2>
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
        </div>
      </section>
      <footer className={cn(IN, 'pb-24 sm:pb-20')}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4">
          {install && <Button id="install" variant="secondary" onClick={install}>{t('install')}</Button>}
          <Button id="about" variant="ghost" className="-ms-3 me-auto px-3 underline underline-offset-4" onClick={() => setAbout(true)}>{t('behind')}</Button>
          <span><BuiltBy t={t} /></span>
        </div>
      </footer>
      {adding && <NewSolat title={t('custom')} rakaat t={t} onClose={() => setAdding(false)} onSave={(name, r) => {
        set((o) => savePreset(o, newPlan(name, r)))
        addEventListener('popstate', onPlan, { once: true }) // the closing dialog steps back in the browser's history first
        setAdding(false)
      }} />}
      {placing && <PlaceDialog s={s} set={set} t={t} onClose={() => setPlacing(false)} />}
      {about && <About t={t} onClose={() => setAbout(false)} />}
      <BottomBar scaleGone={scaleGone} scale={s.scale} set={set} t={t} undo={undo} onUndone={() => setUndo(null)} />
    </main>
  )
}
