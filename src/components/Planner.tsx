import { useState, type ReactNode } from 'react'
import { ArrowLeftIcon, BookmarkPlusIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Body } from '@/components/Figure'
import { Doorway, Skyline } from '@/components/Hall'
import { ScaleButtons } from '@/components/ScaleButtons'
import { About } from '@/components/About'
import { CameraTest } from '@/components/CameraTest'
import { LanguagePicker } from '@/components/LanguagePicker'
import { SurahPicker } from '@/components/SurahPicker'
import { BottomBar, useGone, useUndo } from '@/components/BottomBar'
import { NewSolat } from '@/components/NewSolat'
import { Input } from '@/components/ui/input'
import { afterName, AFTERS, MAX_RAKAAT, pickLabel, planName, SHOWS, SOLAT, surahOf, type Pick, type Plan, type Pose, type SolatId } from '@/lib/solat'
import { changePlan, newPlan, planOf, removePreset, savePreset, showAll, type SetSettings, type Settings } from '@/lib/settings'
import { TODAY } from '@/lib/sky'
import { cn } from '@/lib/utils'
import { MENUS, type T } from '@/lib/i18n'

const IN = 'mx-auto w-full max-w-[calc(1240px+8vw)] px-[max(16px,4vw)]'

function Choice<V extends string>({ label, value, items, onChange }: { label: string; value: V | ''; items: [V, string][]; onChange: (v: V) => void }) {
  return <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as V)}>{items.map(([v, text]) => <ToggleGroupItem key={v} value={v}>{text}</ToggleGroupItem>)}</ToggleGroup>
}
const Check = ({ id, on, set, children }: { id: string; on: boolean; set: (v: boolean) => void; children: ReactNode }) => <Label htmlFor={id} className="min-h-11"><Checkbox id={id} checked={on} onCheckedChange={(v) => set(v === true)} />{children}</Label>
/** A group of settings. */
const Panel = ({ title, children }: { title: string; children: ReactNode }) => <section className="rounded-2xl border border-line bg-card px-5 py-6 [--chip:var(--g)] sm:px-7"><h2 className="mb-3.5 font-title text-3xl leading-tight font-bold">{title}</h2>{children}</section>
const H = ({ children }: { children: ReactNode }) => <h3 className="mt-5 mb-2 font-bold">{children}</h3>
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-soft">{children}</p>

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
  const [start, gone] = useGone<HTMLButtonElement>(), [size, scaleGone] = useGone<HTMLDivElement>()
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
      <header className="relative isolate overflow-hidden text-white">
        <Skyline masjid={TODAY} size={cn('left-1/2 w-72 -translate-x-1/2 sm:w-[24rem]', name.length > 9 ? 'sm:left-auto sm:right-[4vw] sm:translate-x-0' : 'sm:max-lg:left-auto sm:max-lg:right-[4vw] sm:max-lg:translate-x-0')} />
        <div className={IN}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-3 sm:pt-6">
            <div className="-ms-3 flex items-center gap-1 text-lg"><Button id="home" variant="ghost" size="icon" aria-label={t('home')} onClick={onHome}><ArrowLeftIcon className="size-6 rtl:rotate-180" /></Button>{t('plan')}</div>
            <div className="flex flex-wrap items-center gap-4 max-sm:hidden">
              <div ref={size} className="rounded-[10px] border border-line bg-background text-foreground"><ScaleButtons scale={s.scale} set={set} t={t} /></div>
              <Button id="begin" ref={start} size="lg" onClick={onBegin} disabled={busy}>{busy ? t('loading') : t('begin', { s: name })}</Button>
            </div>
          </div>
          <div className="on-sky min-h-60 pt-2 pb-36 max-sm:text-center sm:min-h-58 sm:pt-16 sm:pb-10">
            <h1 tabIndex={-1} dir="auto" className="font-title text-5xl leading-[1.15] font-bold wrap-anywhere sm:max-w-[55%] sm:text-[clamp(3rem,5vw,4.25rem)]">{name}</h1>
            <p className="mt-1 sm:text-xl">{now.r} {t('rakaat')}</p>
          </div>
        </div>
      </header>

      <section className="bg-(--w0) pt-7">
        <div className={IN}>
          {failed && <p role="alert" className="mb-5 rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground">{t('loadFail')}</p>}
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-5">
            <div><h2 className="mb-2.5 font-bold">{t('usual')}</h2>
              <Choice<SolatId> label={t('usual')} value={now.id ? '' : s.solat} items={SOLAT.map((x) => [x.id, t(x.id)])} onChange={(solat) => { set({ solat, preset: '' }); setUndo(null) }} /></div>
            <div><h2 className="mb-2.5 font-bold">{t('mine')}</h2>
              <div className="flex flex-wrap gap-2">
                {s.presets.length > 0 && <Choice label={t('mine')} value={now.id} items={s.presets.map((x) => [x.id, x.name])} onChange={(id) => { set({ preset: id }); setUndo(null) }} />}
                <Button id="custom" variant="outline" className="px-4" onClick={() => setAdding('new')}><PlusIcon aria-hidden="true" />{t('custom')}</Button>
                <Button id="savePreset" variant="outline" className="px-4" onClick={() => setAdding('save')}><BookmarkPlusIcon aria-hidden="true" />{t('savePreset')}</Button>
              </div></div>
          </div>
          {now.id && <div id="preset" className="mt-6 rounded-2xl border border-line bg-card px-6 py-5 [--chip:var(--g)]">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <NameField key={now.id} value={now.name} onChange={(v) => edit({ name: v })} t={t} />
              {own && <div><div className="mb-1">{t('rakaat')}</div><Choice label={t('rakaat')} value={String(now.r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => edit({ r: +v })} /></div>}
              {own && now.r > 2 && <Check id="awal" on={now.awal} set={(awal) => edit({ awal })}>{t('p_awal')} ({t('rakaatN', { n: 2 })})</Check>}
              <Button id="removePreset" variant="ghost" className="-mx-3 px-3 sm:ms-auto" onClick={() => { keepUndo(); set((o) => removePreset(o, now.id)) }}><Trash2Icon aria-hidden="true" /><span className="wrap-anywhere">{t('remove', { s: now.name })}</span></Button>
            </div>
            <Note>{t('autoSave')}</Note>
          </div>}
          <div className="flex flex-wrap justify-center gap-x-7 gap-y-5 pt-9">
            {plan.map((row, r) => (
              <div key={r} data-rakaat={r + 1} className="relative isolate flex min-h-93 max-w-[35rem] flex-[1_1_16.5rem] flex-col gap-2.5 px-7 pt-[clamp(4.75rem,6vw,5.75rem)] pb-6 text-center text-white sm:min-h-[28rem]">
                <Doorway seed={r} />
                <h2 className="font-title text-3xl leading-tight font-bold">{t('rakaatN', { n: r + 1 })}</h2>
                <p><span lang="ar" className="font-quran text-xl leading-relaxed">{surahOf(1).ar}</span> {surahOf(1).name}</p>
                {row.map((p, j) => (
                  <div key={j} className="relative flex flex-1">
                    <button onClick={() => setSlot({ r, j })} aria-label={t('change', { s: pickLabel(p) })} className="min-w-0 flex-1 cursor-pointer rounded-[14px] border border-white/35 bg-[#0a1026]/40 px-3 py-2 outline-none hover:bg-[#0a1026]/60 focus-visible:ring-[3px] focus-visible:ring-white">
                      <span lang="ar" className={cn('block truncate font-quran', row.length > 1 ? 'text-4xl/[1.8]' : 'text-5xl/[1.8]')}>{surahOf(p.s).ar}</span><span className="text-lg font-bold">{pickLabel(p)}</span>
                    </button>
                    <Button variant="ghost" size="icon" className="absolute end-0 top-0 focus-visible:ring-white" aria-label={t('remove', { s: pickLabel(p) })} onClick={() => { keepUndo(); change((x) => { x[r].splice(j, 1) }) }}><XIcon /></Button>
                  </div>
                ))}
                <Button variant="ghost" className="mt-auto w-full rounded-xl bg-[#0a1026]/80 hover:bg-[#0a1026] focus-visible:ring-white" onClick={() => setSlot({ r, j: row.length })}><PlusIcon aria-hidden="true" />{t('addSurah')}</Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="h-3.5 bg-linear-to-b from-(--f1) to-background" />
      <div className={cn(IN, 'pt-7 pb-28')}>
        <h2 className="mb-4 font-title text-3xl leading-tight font-bold">{t('each')}</h2>
        <div dir="ltr" className="grid grid-cols-[repeat(auto-fit,minmax(max(22%,4.5rem),1fr))] gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(max(11%,4.5rem),1fr))]">
          {route.map(([pose, name], i) => <div key={i} className="flex flex-col justify-end gap-1.5 text-center"><svg viewBox="0 0 110 114" className="mx-auto block h-18 sm:h-27" aria-hidden="true"><Body pose={pose} color="var(--ink)" /></svg><span className="px-1 text-sm">{name}</span></div>)}
        </div>
        <div className="mt-9 grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-2 lg:grid-cols-3 [&>div]:grid [&>div]:grid-cols-[minmax(0,1fr)] [&>div]:gap-5">
          <div>
            <Panel title={t('show')}>
            <Choice label={t('show')} value={preset} items={[['all', t('everything')], ['surah', t('surahsOnly')]]} onChange={(v) => edit({ show: { ...showAll(v === 'all'), ...(own && v === 'all' && { qunut: now.show.qunut }) } })} />
            <div className="mt-3">{shows.map((k) => <Check key={k} id={`show-${k}`} on={now.show[k]} set={(v) => edit({ show: { ...now.show, [k]: v } })}>{showText[k]}</Check>)}</div>
            </Panel>
            <Panel title={t('access')}>
            <Check id="bigButtons" on={s.bigButtons} set={(bigButtons) => set({ bigButtons })}>{t('bigButtons')}</Check>
            <Check id="dwell" on={s.dwell} set={(dwell) => set({ dwell })}>{t('dwell')}</Check>
            <Note>{t('accessNote')}</Note>
            </Panel>
          </div>
          <div>
            <Panel title={t('looks')}>
            <LanguagePicker value={s.lang} onChange={(lang) => set({ lang })} t={t} />
            {!MENUS[s.lang] && <Note>{t('enOnly')}</Note>}
            <div className="mt-2"><Check id="meaning" on={s.meaning} set={(meaning) => set({ meaning })}>{t('meaning')}</Check><Check id="translit" on={s.translit} set={(translit) => set({ translit })}>{t('translit')}</Check></div>
            <H>{t('colours')}</H>
            <Choice label={t('colours')} value={s.look} items={[['light', t('light')], ['dark', t('dark')], ['pure', t('pure')]]} onChange={(look) => set({ look })} />
            <Check id="contrast" on={s.contrast} set={(contrast) => set({ contrast })}>{t('contrast')}</Check>
            <H>{t('screen')}</H>
            <Choice label={t('screen')} value={String(s.rot) as '0' | '90' | '270'} items={[['0', t('normal')], ['90', t('turnedR')], ['270', t('turnedL')]]} onChange={(v) => set({ rot: +v as Settings['rot'] })} />
            <Note>{t('screenNote')}</Note>
            </Panel>
            <Panel title={t('about')}>
            <Note>{t('aboutNote')}</Note><Note>{t('aboutAI')}</Note>
            <Button id="about" variant="outline" className="mt-3" onClick={() => setAbout(true)}>{t('behind')}</Button>
            </Panel>
          </div>
          <div>
            <Panel title={t('after')}>
            {AFTERS.map((k) => <Check key={k} id={`after-${k}`} on={now.after.includes(k)} set={(v) => edit({ after: AFTERS.filter((x) => (x === k ? v : now.after.includes(x))) })}>{afterName(k, t)}</Check>)}
            </Panel>
            <Panel title={t('moves')}>
            <Check id="camera" on={s.camera} set={(camera) => set({ camera })}>{t('useCam')}</Check>
            <Button id="testCam" variant="outline" className="my-1" onClick={() => setTesting(true)}>{t('testCam')}</Button>
            <Check id="timed" on={s.timed} set={(timed) => set({ timed })}>{t('timed')}</Check>
            {s.timed && <><p>{t('pace', { n: s.pace })}</p><Slider aria-label={t('pace', { n: s.pace })} min={15} max={110} step={5} value={[s.pace]} onValueChange={([pace]) => set({ pace })} /></>}
            <ul className="mt-3 text-[.95rem]">
              {[[t('next'), `${t('click')}, →, Space, Page Down`], [t('back'), `${t('rightClick')}, ←, Page Up`], [t('end'), 'Esc']].map(([a, b]) => <li key={a} className="flex justify-between gap-4 border-t border-line py-2"><span>{a}</span><span className="text-end">{b}</span></li>)}
            </ul>
            <Note>{t('keysNote')}</Note><Note>{t('touchNote')}</Note>
            </Panel>
          </div>
        </div>
      </div>

      <BottomBar scaleGone={scaleGone} scale={s.scale} set={set} t={t} undo={undo} onUndone={() => setUndo(null)}>
        {gone && <Button id="begin2" className="min-h-12 max-w-full max-sm:flex-1 max-sm:px-3" onClick={onBegin} disabled={busy}>{busy ? t('loading') : t('begin', { s: name })}</Button>}
      </BottomBar>
      {slot && <SurahPicker rakaat={slot.r + 1} current={plan[slot.r][slot.j]} t={t} onClose={() => setSlot(null)} onPick={(p) => { change((x) => { x[slot.r][slot.j] = p }); setSlot(null) }} />}
      {adding && <NewSolat title={t(adding === 'new' ? 'custom' : 'savePreset')} rakaat={adding === 'new'} t={t} onClose={() => setAdding(null)}
        onSave={(name, r) => { set((o) => savePreset(o, adding === 'new' ? newPlan(name, r) : { ...planOf(o), name })); setUndo(null); setAdding(null) }} />}
      {about && <About t={t} onClose={() => setAbout(false)} />}
      {testing && <CameraTest rot={s.rot} t={t} onClose={() => setTesting(false)} />}
    </main>
  )
}
