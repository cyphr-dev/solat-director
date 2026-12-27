import { useState } from 'react'
import { BookmarkPlusIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Body } from '@/components/Figure'
import { Doorway, rise } from '@/components/Hall'
import { NewSolat } from '@/components/NewSolat'
import { Flow, Tiles, rem } from '@/components/Pages'
import { Check, Choice, Note, Panel } from '@/components/Panel'
import { Screen, useParts } from '@/components/Screen'
import { SurahPicker } from '@/components/SurahPicker'
import { afterName, AFTERS, MAX_RAKAAT, pickLabel, planName, SHOWS, surahOf, type Pick, type Plan, type Pose } from '@/lib/solat'
import { changePlan, planOf, removePreset, savePreset, showAll, type SetSettings, type Settings } from '@/lib/settings'
import { useUndo } from '@/lib/undo'
import { cn } from '@/lib/utils'
import type { T } from '@/lib/i18n'

/** The name of a saved solat. An empty name is never saved. */
function NameField({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: T }) {
  const [text, setText] = useState(value)
  return <Label htmlFor="name" className="w-full flex-col items-start gap-1">{t('name')}<Input id="name" dir="auto" autoComplete="off" maxLength={40} value={text} onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) onChange(e.target.value.trim()) }} onBlur={() => setText(value)} /></Label>
}

const PARTS = ['rakaat', 'show', 'after', 'mine'] as const

export function Planner({ s, set, t, onBegin, onBack, busy, failed }: { s: Settings; set: SetSettings; t: T; onBegin: () => void; onBack: () => void; busy: boolean; failed: boolean }) {
  const [slot, setSlot] = useState<{ r: number; j: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const [undo, setUndo] = useUndo()
  const { part, last, past, open } = useParts(PARTS, 'rakaat', t)
  const now = planOf(s), plan = now.rows.slice(0, now.r), name = planName(now, t), own = now.solat === null
  const edit = (x: Partial<Omit<Plan, 'id' | 'solat'>>) => set((o) => changePlan(o, x))
  const change = (f: (p: Pick[][]) => void) => { const p = now.rows.map((r) => [...r]); f(p); edit({ rows: p }) }
  const keepUndo = () => { const { plans, presets, preset, recent } = s; setUndo(() => set({ plans, presets, preset, recent })) }
  const shows = SHOWS.filter((k) => k !== 'qunut' || !now.id || own || now.solat === 'subuh')
  // Qunut in a solat of one's own is a separate choice, so "Everything" leaves it as it is.
  const preset = shows.every((k) => now.show[k] || (own && k === 'qunut')) ? 'all' : shows.every((k) => now.show[k] === (k === 'surah')) ? 'surah' : ''
  const showText = { iftitah: t('p_iftitah'), fatihah: surahOf(1).name, surah: t('r_surah'), ruku: t('r_ruku'), sujud: t('r_sujud'), tahiyat: t('r_tahiyat'), doa: t('r_doa'), qunut: t(own ? 'lastQunut' : 'r_qunut') }
  const route: [Pose, string][] = [['takbir', 'Takbir'], ['stand', t('sUp')], ['ruku', t('p_ruku')], ['rise', t('p_itidal')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')]]
  const shared = { t, past, last, bar: <Button id="begin" className="min-h-[clamp(44px,2.75rem,56px)] shrink px-4 leading-tight wide:px-8 wide:text-lg" onClick={onBegin} disabled={busy}>{busy ? t('loading') : t('begin', { s: name })}</Button> }

  return (
    <Screen title={name} note={`${now.r} ${t('rakaat')}`} parts={PARTS.map((k) => [k, t(k)])} part={part} onPart={open} onBack={onBack} s={s} set={set} t={t} undo={undo}>
      {failed && <p role="alert" className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">{t('loadFail')}</p>}
      {part === 'rakaat' && <Tiles key="rakaat" {...shared} fill items={plan} minW={innerHeight < 28 * rem() && plan.some((r) => r.length > 1) ? 16 : 10} minH={17} maxCols={4} render={(row, r, { w, h }) => {
        const u = rem(), low = h < 16 * u
        return (
          <div key={r} data-rakaat={r + 1} className="relative isolate flex min-w-0 flex-col items-stretch gap-1.5 px-4 pb-3 text-center text-white" style={{ paddingTop: rise(w, h) * (low ? .36 : .42) + 8 }}>
            <Doorway seed={r} />
            <h2 className="font-title text-2xl leading-tight font-bold">{t('rakaatN', { n: r + 1 })}</h2>
            {!low && <p className="leading-tight"><span lang="ar" className="font-quran text-lg leading-relaxed">{surahOf(1).ar}</span> {surahOf(1).name}</p>}
            <Tiles t={t} fill side items={row} minW={99} minH={3} gap={.4} render={(p, j, { h }) => {
              const big = h > 7 * u
              return (
                <div key={j} className="relative flex min-w-0">
                  <button onClick={() => setSlot({ r, j })} aria-label={t('change', { s: pickLabel(p) })} className={cn('flex min-w-0 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-[14px] border border-white/35 bg-[#0a1026]/40 ps-3 pe-11 leading-tight outline-none hover:bg-[#0a1026]/60 focus-visible:ring-[3px] focus-visible:ring-white', big && 'flex-col px-3')}>
                    {big && <span lang="ar" className="max-w-full truncate font-quran text-4xl/[1.8]">{surahOf(p.s).ar}</span>}<span className={cn('line-clamp-2 font-bold', big && 'text-lg')}>{pickLabel(p)}</span>
                  </button>
                  <Button variant="ghost" size="icon" className="absolute end-0 top-0 size-11 focus-visible:ring-white" aria-label={t('remove', { s: pickLabel(p) })} onClick={() => { keepUndo(); change((x) => { x[r].splice(j, 1) }) }}><XIcon /></Button>
                </div>
              )
            }} />
            <Button data-add={r + 1} variant="ghost" className="w-full rounded-xl bg-[#0a1026]/80 px-2 leading-tight hover:bg-[#0a1026] focus-visible:ring-white" onClick={() => setSlot({ r, j: row.length })}><PlusIcon aria-hidden="true" />{t('addSurah')}</Button>
          </div>
        )
      }} />}
      {part === 'show' && <Flow key="show" {...shared} minW={19}>
        <Panel title={t('show')}>
          <Choice label={t('show')} value={preset} items={[['all', t('everything')], ['surah', t('surahsOnly')]]} onChange={(v) => edit({ show: { ...showAll(v === 'all'), ...(own && v === 'all' && { qunut: now.show.qunut }) } })} />
          {shows.map((k) => <Check key={k} id={`show-${k}`} on={now.show[k]} set={(v) => edit({ show: { ...now.show, [k]: v } })}>{showText[k]}</Check>)}
        </Panel>
        <Panel title={t('each')}>
          <div dir="ltr" className="grid grid-cols-[repeat(auto-fit,minmax(4.2rem,1fr))] gap-y-3">
            {route.map(([pose, name], i) => <div key={i} className="flex flex-col justify-end gap-1 text-center"><svg viewBox="0 0 110 114" className="mx-auto block h-16" aria-hidden="true"><Body pose={pose} color="var(--ink)" /></svg><span className="text-sm leading-tight wrap-anywhere">{name}</span></div>)}
          </div>
        </Panel>
      </Flow>}
      {part === 'after' && <Flow key="after" {...shared} minW={19}>
        <Panel title={t('after')}>{AFTERS.map((k) => <Check key={k} id={`after-${k}`} on={now.after.includes(k)} set={(v) => edit({ after: AFTERS.filter((x) => (x === k ? v : now.after.includes(x))) })}>{afterName(k, t)}</Check>)}</Panel>
      </Flow>}
      {part === 'mine' && <Flow key="mine" {...shared} minW={19}>
        {now.id ? <Panel title={t('mine')}>
          <NameField key={now.id} value={now.name} onChange={(v) => edit({ name: v })} t={t} />
          {own && <div className="mt-3"><div className="mb-1">{t('rakaat')}</div><Choice label={t('rakaat')} value={String(now.r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => edit({ r: +v })} /></div>}
          {own && now.r > 2 && <Check id="awal" on={now.awal} set={(awal) => edit({ awal })}>{t('p_awal')} ({t('rakaatN', { n: 2 })})</Check>}
          <Note>{t('autoSave')}</Note>
          <Button id="removePreset" variant="ghost" className="mt-2 -ms-3 px-3" onClick={() => { keepUndo(); set((o) => removePreset(o, now.id)) }}><Trash2Icon aria-hidden="true" /><span className="wrap-anywhere">{t('remove', { s: now.name })}</span></Button>
        </Panel> : <Panel title={t('mine')}>
          <p className="leading-relaxed">{t('noMine')}</p>
          <Button id="savePreset" variant="outline" className="mt-4 px-4" onClick={() => setSaving(true)}><BookmarkPlusIcon aria-hidden="true" />{t('savePreset')}</Button>
        </Panel>}
      </Flow>}
      {slot && <SurahPicker rakaat={slot.r + 1} current={plan[slot.r][slot.j]} t={t} onClose={() => setSlot(null)} onPick={(p) => { change((x) => { x[slot.r][slot.j] = p }); setSlot(null) }} />}
      {saving && <NewSolat title={t('savePreset')} rakaat={false} t={t} onClose={() => setSaving(false)} onSave={(name) => { set((o) => savePreset(o, { ...planOf(o), name })); setUndo(null); setSaving(false) }} />}
    </Screen>
  )
}
