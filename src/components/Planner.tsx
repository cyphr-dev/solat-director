import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftIcon, BookmarkPlusIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Body } from '@/components/Figure'
import { About } from '@/components/About'
import { CameraTest } from '@/components/CameraTest'
import { LanguagePicker } from '@/components/LanguagePicker'
import { SurahPicker } from '@/components/SurahPicker'
import { BottomBar, useUndo } from '@/components/BottomBar'
import { NewSolat } from '@/components/NewSolat'
import { Input } from '@/components/ui/input'
import { afterName, AFTERS, MAX_RAKAAT, pickLabel, planName, SHOWS, SOLAT, surahOf, type Pick, type Plan, type Pose, type SolatId } from '@/lib/solat'
import { changePlan, newPlan, planOf, removePreset, savePreset, showAll, type SetSettings, type Settings } from '@/lib/settings'
import { MENUS, type T } from '@/lib/i18n'

const IN = 'mx-auto w-full max-w-[1240px] px-[max(16px,4vw)]'

function Choice<V extends string>({ label, value, items, onChange }: { label: string; value: V | ''; items: [V, string][]; onChange: (v: V) => void }) {
  return <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as V)}>{items.map(([v, text]) => <ToggleGroupItem key={v} value={v}>{text}</ToggleGroupItem>)}</ToggleGroup>
}
const Check = ({ id, on, set, children }: { id: string; on: boolean; set: (v: boolean) => void; children: ReactNode }) => <Label htmlFor={id} className="min-h-11"><Checkbox id={id} checked={on} onCheckedChange={(v) => set(v === true)} />{children}</Label>
const H = ({ children }: { children: ReactNode }) => <h3 className="mt-5 mb-2 font-bold">{children}</h3>
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-white/90">{children}</p>

/** The name of a saved solat. An empty name is never saved. */
function NameField({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: T }) {
  const [text, setText] = useState(value)
  return <Label htmlFor="name" className="w-full max-w-80 flex-col items-start gap-1">{t('name')}<Input id="name" dir="auto" autoComplete="off" maxLength={40} value={text} onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) onChange(e.target.value.trim()) }} onBlur={() => setText(value)} /></Label>
}

export function Planner({ s, set, t, onBegin, onHome, busy, failed }: { s: Settings; set: SetSettings; t: T; onBegin: () => void; onHome: () => void; busy: boolean; failed: boolean }) {
  const [slot, setSlot] = useState<{ r: number; j: number } | null>(null)
  const [about, setAbout] = useState(false)
  const [adding, setAdding] = useState<'new' | 'save' | null>(null)
  const [testing, setTesting] = useState(false)
  const [undo, setUndo] = useUndo()
  const start = useRef<HTMLButtonElement>(null), [gone, setGone] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(([e]) => setGone(!e.isIntersecting)); o.observe(start.current!); return () => o.disconnect() }, [])
  const now = planOf(s), plan = now.rows.slice(0, now.r), name = planName(now, t), own = now.solat === null
  const edit = (x: Partial<Omit<Plan, 'id' | 'solat'>>) => set((o) => changePlan(o, x))
  const change = (f: (p: Pick[][]) => void) => { const p = now.rows.map((r) => [...r]); f(p); edit({ rows: p }) }
  const keepUndo = () => { const { plans, presets, preset, recent } = s; setUndo(() => set({ plans, presets, preset, recent })) }
  const shows = SHOWS.filter((k) => k !== 'qunut' || !now.id || own || now.solat === 'subuh')
  // Qunut in a solat of one's own is a separate choice, so "Everything" leaves it as it is.
  const preset = shows.every((k) => now.show[k] || (own && k === 'qunut')) ? 'all' : shows.every((k) => now.show[k] === (k === 'surah')) ? 'surah' : ''
  const showText = { iftitah: t('p_iftitah'), fatihah: surahOf(1).name, surah: t('r_surah'), ruku: t('r_ruku'), sujud: t('r_sujud'), tahiyat: t('r_tahiyat'), doa: t('r_doa'), qunut: t(own ? 'lastQunut' : 'r_qunut') }
  const route: [Pose, string][] = [['takbir', 'Takbir'], ['stand', t('sUp')], ['ruku', t('p_ruku')], ['rise', t('p_itidal')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')]]

  return (
    <main>
      <section className="border-b-4 border-white bg-[linear-gradient(var(--sky-top),var(--sky)_70%,var(--sky-low))]">
        <div className={IN}>
          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-6 pb-5">
            <div className="flex items-center gap-2"><Button id="home" variant="ghost" size="icon" aria-label={t('home')} onClick={onHome}><ArrowLeftIcon className="size-6 rtl:rotate-180" /></Button><h1 tabIndex={-1} className="text-[clamp(1.7rem,4vw,2.5rem)] leading-tight font-bold">{t('plan')}</h1></div>
            <Button id="begin" ref={start} size="lg" onClick={onBegin} disabled={busy}>{busy ? t('loading') : t('begin', { s: name })}</Button>
          </header>
          {failed && <p role="alert" className="mb-4 rounded-md bg-primary px-4 py-3 font-bold">{t('loadFail')}</p>}
          <Choice<SolatId> label="Solat" value={now.id ? '' : s.solat} items={SOLAT.map((x) => [x.id, t(x.id)])} onChange={(solat) => { set({ solat, preset: '' }); setUndo(null) }} />
          <h2 className="mt-5 mb-2 font-bold">{t('mine')}</h2>
          <div className="flex flex-wrap gap-2">
            {s.presets.length > 0 && <Choice label={t('mine')} value={now.id} items={s.presets.map((x) => [x.id, x.name])} onChange={(id) => { set({ preset: id }); setUndo(null) }} />}
            <Button id="custom" variant="outline" onClick={() => setAdding('new')}><PlusIcon aria-hidden="true" />{t('custom')}</Button>
            <Button id="savePreset" variant="outline" onClick={() => setAdding('save')}><BookmarkPlusIcon aria-hidden="true" />{t('savePreset')}</Button>
          </div>
          {now.id && <div id="preset" className="mt-4 rounded-md bg-slide p-4">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <NameField key={now.id} value={now.name} onChange={(v) => edit({ name: v })} t={t} />
              {own && <div><div className="mb-1">{t('rakaat')}</div><Choice label={t('rakaat')} value={String(now.r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => edit({ r: +v })} /></div>}
              {own && now.r > 2 && <Check id="awal" on={now.awal} set={(awal) => edit({ awal })}>{t('p_awal')} ({t('rakaatN', { n: 2 })})</Check>}
              <Button id="removePreset" variant="ghost" className="-mx-3 px-3 sm:ms-auto" onClick={() => { keepUndo(); set((o) => removePreset(o, now.id)) }}><Trash2Icon aria-hidden="true" /><span className="wrap-anywhere">{t('remove', { s: now.name })}</span></Button>
            </div>
            <Note>{t('autoSave')}</Note>
          </div>}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-5 py-7">
            {plan.map((row, r) => (
              <div key={r} data-rakaat={r + 1}>
                <h2 className="mb-2.5 flex items-center gap-2.5 text-lg font-bold after:h-0.5 after:flex-1 after:bg-white/40">{t('rakaatN', { n: r + 1 })}</h2>
                <div className="grid gap-2">
                  <div className="rounded-md bg-slide px-3 pt-1.5 pb-2 text-center"><span lang="ar" className="block font-quran text-xl leading-relaxed text-white/75">{surahOf(1).ar}</span><span className="text-sm text-white/85">{surahOf(1).name}</span></div>
                  {row.map((p, j) => (
                    <div key={j} className="relative">
                      <button onClick={() => setSlot({ r, j })} aria-label={t('change', { s: pickLabel(p) })} className="block w-full cursor-pointer rounded-md bg-slide px-3 pt-2 pb-3 text-center outline-none hover:brightness-150 focus-visible:ring-[3px] focus-visible:ring-ring">
                        <span lang="ar" className="block truncate font-quran text-4xl leading-[1.75]">{surahOf(p.s).ar}</span><span className="text-sm text-white/85">{pickLabel(p)}</span>
                      </button>
                      <Button variant="ghost" size="icon" className="absolute end-0 top-0" aria-label={t('remove', { s: pickLabel(p) })} onClick={() => { keepUndo(); change((x) => { x[r].splice(j, 1) }) }}><XIcon /></Button>
                    </div>
                  ))}
                  <Button variant="outline" onClick={() => setSlot({ r, j: row.length })}>{t('addSurah')}</Button>
                </div>
              </div>
            ))}
          </div>
          <div dir="ltr" className="grid grid-cols-4 gap-y-6 sm:grid-cols-8">
            {route.map(([pose, name], i) => <div key={i} className="flex flex-col justify-end text-center"><span className="px-1 text-sm">{name}</span><svg viewBox="0 0 110 114" className="block w-full" aria-hidden="true"><Body pose={pose} /></svg></div>)}
          </div>
        </div>
      </section>

      <section className="bg-[linear-gradient(var(--earth-top),var(--earth)_60%)] pt-8 pb-28">
        <div className={`${IN} grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] items-start gap-x-12 gap-y-10`}>
          <div>
            <h2 className="mb-3.5 text-xl font-bold">{t('show')}</h2>
            <Choice label={t('show')} value={preset} items={[['all', t('everything')], ['surah', t('surahsOnly')]]} onChange={(v) => edit({ show: { ...showAll(v === 'all'), ...(own && v === 'all' && { qunut: now.show.qunut }) } })} />
            <div className="mt-3">{shows.map((k) => <Check key={k} id={`show-${k}`} on={now.show[k]} set={(v) => edit({ show: { ...now.show, [k]: v } })}>{showText[k]}</Check>)}</div>
            <H>{t('after')}</H>
            {AFTERS.map((k) => <Check key={k} id={`after-${k}`} on={now.after.includes(k)} set={(v) => edit({ after: AFTERS.filter((x) => (x === k ? v : now.after.includes(x))) })}>{afterName(k, t)}</Check>)}
          </div>
          <div>
            <h2 className="mb-3.5 text-xl font-bold">{t('looks')}</h2>
            <H>{t('language')}</H>
            <LanguagePicker value={s.lang} onChange={(lang) => set({ lang })} t={t} />
            {!MENUS[s.lang] && <Note>{t('enOnly')}</Note>}
            <div className="mt-2"><Check id="meaning" on={s.meaning} set={(meaning) => set({ meaning })}>{t('meaning')}</Check><Check id="translit" on={s.translit} set={(translit) => set({ translit })}>{t('translit')}</Check></div>
            <H>{t('colours')}</H>
            <Choice label={t('colours')} value={s.look} items={[['light', t('light')], ['dark', t('dark')], ['pure', t('pure')]]} onChange={(look) => set({ look })} />
            <Check id="contrast" on={s.contrast} set={(contrast) => set({ contrast })}>{t('contrast')}</Check>
            <H>{t('screen')}</H>
            <Choice label={t('screen')} value={String(s.rot) as '0' | '90' | '270'} items={[['0', t('normal')], ['90', t('turnedR')], ['270', t('turnedL')]]} onChange={(v) => set({ rot: +v as Settings['rot'] })} />
            <Note>{t('screenNote')}</Note>
          </div>
          <div>
            <h2 className="mb-3.5 text-xl font-bold">{t('moves')}</h2>
            <Check id="camera" on={s.camera} set={(camera) => set({ camera })}>{t('useCam')}</Check>
            <Button id="testCam" variant="secondary" className="my-1" onClick={() => setTesting(true)}>{t('testCam')}</Button>
            <Check id="timed" on={s.timed} set={(timed) => set({ timed })}>{t('timed')}</Check>
            {s.timed && <><p>{t('pace', { n: s.pace })}</p><Slider aria-label={t('pace', { n: s.pace })} min={15} max={110} step={5} value={[s.pace]} onValueChange={([pace]) => set({ pace })} /></>}
            <ul className="mt-3 text-[.95rem]">
              {[[t('next'), `${t('click')}, →, Space, Page Down`], [t('back'), `${t('rightClick')}, ←, Page Up`], [t('end'), 'Esc']].map(([a, b]) => <li key={a} className="flex justify-between gap-4 border-t border-white/25 py-2"><span>{a}</span><span className="text-end">{b}</span></li>)}
            </ul>
            <Note>{t('keysNote')}</Note><Note>{t('touchNote')}</Note>
          </div>
          <div>
            <h2 className="mb-3.5 text-xl font-bold">{t('access')}</h2>
            <Check id="bigButtons" on={s.bigButtons} set={(bigButtons) => set({ bigButtons })}>{t('bigButtons')}</Check>
            <Check id="dwell" on={s.dwell} set={(dwell) => set({ dwell })}>{t('dwell')}</Check>
            <Note>{t('accessNote')}</Note>
          </div>
          <div>
            <h2 className="mb-3.5 text-xl font-bold">{t('about')}</h2>
            <Note>{t('aboutNote')}</Note><Note>{t('aboutAI')}</Note>
            <Button id="about" variant="secondary" className="mt-3" onClick={() => setAbout(true)}>{t('behind')}</Button>
          </div>
        </div>
      </section>

      <BottomBar scale={s.scale} set={set} t={t} undo={undo} onUndone={() => setUndo(null)}>
        {gone && <Button id="begin2" className="min-h-12 shadow-lg" onClick={onBegin} disabled={busy}>{busy ? t('loading') : t('begin', { s: name })}</Button>}
      </BottomBar>
      {slot && <SurahPicker rakaat={slot.r + 1} current={plan[slot.r][slot.j]} t={t} onClose={() => setSlot(null)} onPick={(p) => { change((x) => { x[slot.r][slot.j] = p }); setSlot(null) }} />}
      {adding && <NewSolat title={t(adding === 'new' ? 'custom' : 'savePreset')} rakaat={adding === 'new'} t={t} onClose={() => setAdding(null)}
        onSave={(name, r) => { set((o) => savePreset(o, adding === 'new' ? newPlan(name, r) : { ...planOf(o), name })); setUndo(null); setAdding(null) }} />}
      {about && <About t={t} onClose={() => setAbout(false)} />}
      {testing && <CameraTest rot={s.rot} t={t} onClose={() => setTesting(false)} />}
    </main>
  )
}
