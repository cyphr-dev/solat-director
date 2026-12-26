import { useState } from 'react'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Body } from '@/components/Figure'
import { ScaleButtons } from '@/components/ScaleButtons'
import { LanguagePicker } from '@/components/LanguagePicker'
import hadith from '@/data/hadith.json'
import { cn } from '@/lib/utils'
import { pickLabel, SOLAT, surahOf } from '@/lib/solat'
import type { SetSettings, Settings } from '@/lib/settings'
import { About, BuiltBy } from '@/components/About'
import { SolatTimes } from '@/components/SolatTimes'
import { useInstall } from '@/lib/install'
import { menuLang, type T } from '@/lib/i18n'

const IN = 'mx-auto w-full max-w-[1240px] px-[max(16px,4vw)]'

export function Home({ s, set, t, onPlan }: { s: Settings; set: SetSettings; t: T; onPlan: () => void }) {
  const [next, setNext] = useState(''), [about, setAbout] = useState(false), install = useInstall()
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
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
            {SOLAT.map((x) => <Button key={x.id} data-solat={x.id} aria-current={x.id === next || undefined} className={cn('min-h-18 flex-col gap-0 text-lg', x.id !== next && 'bg-slide text-white hover:bg-slide hover:brightness-150')} onClick={() => { set({ solat: x.id }); onPlan() }}>{t(x.id)}<span className="text-sm font-normal">{x.r} {t('rakaat')}</span></Button>)}
          </div>
          <h2 className="mt-10 mb-3.5 text-xl font-bold">{t('recent')}</h2>
          {!s.recent.length && <p className="max-w-[60ch] leading-relaxed">{t('noRecent')}</p>}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3">
            {s.recent.map((x) => (
              <div key={x.at} className="relative">
                <button data-recent onClick={() => { set((o) => ({ solat: x.solat, plans: { ...o.plans, [x.solat]: x.plan } })); onPlan() }} className="block h-full w-full cursor-pointer rounded-md bg-slide p-4 text-start outline-none hover:brightness-150 focus-visible:ring-[3px] focus-visible:ring-ring">
                  <span className="block pe-10 text-lg font-bold">{t(x.solat)}</span><span className="block text-sm text-white/80">{when(x.at)}</span>
                  <span className="mt-2 grid gap-0.5">{x.plan.map((r, i) => r.length > 0 && <span key={i} className="flex items-center justify-between gap-3"><span dir="ltr" className="text-sm">{i + 1}. {r.map(pickLabel).join(', ')}</span><span lang="ar" className="shrink-0 font-quran text-xl leading-loose">{r.map((p) => surahOf(p.s).ar).join('، ')}</span></span>)}</span>
                </button>
                <Button variant="ghost" size="icon" className="absolute end-0 top-0" aria-label={t('remove', { s: `${t(x.solat)}, ${when(x.at)}` })} onClick={() => set((o) => ({ recent: o.recent.filter((y) => y.at !== x.at) }))}><XIcon /></Button>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="bg-[var(--earth)] pb-24">
        <div className={`${IN} flex flex-wrap items-center gap-x-6 gap-y-2`}>
          {install && <Button id="install" variant="secondary" onClick={install}>{t('install')}</Button>}
          <Button id="about" variant="ghost" className="-ms-3 px-3 underline underline-offset-4" onClick={() => setAbout(true)}>{t('behind')}</Button>
          <span><BuiltBy t={t} /></span>
        </div>
      </footer>
      {about && <About t={t} onClose={() => setAbout(false)} />}
      <div className="fixed end-3 bottom-3 z-30 rounded-lg bg-slide px-1 shadow-lg [&_.scale]:text-white"><ScaleButtons scale={s.scale} set={set} t={t} /></div>
    </main>
  )
}
