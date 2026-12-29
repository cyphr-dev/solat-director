import { useState } from 'react'
import { BookmarkPlusIcon, HistoryIcon, PencilIcon, PlayIcon, ShuffleIcon, SparklesIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Body } from '@/components/Figure'
import { NewSolat } from '@/components/NewSolat'
import { Flow, rem, Tiles } from '@/components/Pages'
import { Check, Choice, Panel } from '@/components/Panel'
import { RakaatDoor, RakaatRow } from '@/components/Rakaat'
import { Screen, useParts } from '@/components/Screen'
import { SolatDetails } from '@/components/SolatDetails'
import { SurahPicker } from '@/components/SurahPicker'
import { afterName, AFTERS, planName, randomRows, shortRows, SHOWS, surahOf, type Pick, type Plan, type Pose } from '@/lib/solat'
import { changePlan, lastRows, planOf, removePreset, savePreset, showAll, type SetSettings, type Settings } from '@/lib/settings'
import { useUndo } from '@/lib/undo'
import type { T } from '@/lib/i18n'

const PARTS = ['rakaat', 'readings'] as const

export function Planner({ s, set, t, onBegin, onBack, busy, failed }: { s: Settings; set: SetSettings; t: T; onBegin: () => void; onBack: () => void; busy: boolean; failed: boolean }) {
  const [picking, setPicking] = useState<{ r: number; j: number } | null>(null)
  const [saving, setSaving] = useState(false), [editing, setEditing] = useState(false)
  const [undo, setUndo] = useUndo()
  const { part, open } = useParts(PARTS, 'rakaat', t), [slot, setPages] = useState<HTMLElement | null>(null)
  const now = planOf(s), plan = now.rows.slice(0, now.r), name = planName(now, t), own = now.solat === null
  const edit = (x: Partial<Omit<Plan, 'id' | 'solat'>>) => set((o) => changePlan(o, x))
  const change = (f: (p: Pick[][]) => void) => { const p = now.rows.map((r) => [...r]); f(p); edit({ rows: p }) }
  const keepUndo = () => { const { plans, presets, preset, recent } = s; setUndo(() => set({ plans, presets, preset, recent })) }
  const shows = SHOWS.filter((k) => k !== 'qunut' || !now.id || own || now.solat === 'subuh')
  // Qunut in a solat of one's own is a separate choice, so "Everything" leaves it as it is.
  const preset = shows.every((k) => now.show[k] || (own && k === 'qunut')) ? 'all' : shows.every((k) => now.show[k] === (k === 'surah')) ? 'surah' : ''
  const showText = { iftitah: t('p_iftitah'), fatihah: surahOf(1).name, surah: t('r_surah'), ruku: t('r_ruku'), sujud: t('r_sujud'), tahiyat: t('r_tahiyat'), doa: t('r_doa'), qunut: t(own ? 'lastQunut' : 'r_qunut') }
  const route: [Pose, string][] = [['takbir', 'Takbir'], ['stand', t('sUp')], ['ruku', t('p_ruku')], ['rise', t('p_itidal')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')]]
  // One press fills every rakaat. The surahs there before can be put back.
  const fill = (rows: Pick[][]) => { keepUndo(); edit({ rows: now.rows.map((_, i) => rows[i] ?? []) }) }
  const before = lastRows(s), wide = innerWidth >= 40 * rem()
  const quick = [['qShort', SparklesIcon, () => fill(shortRows(now))], ...(before ? [['qLast', HistoryIcon, () => fill(before)] as const] : []), ['qRandom', ShuffleIcon, () => fill(randomRows(now))]] as const

  return (
    <Screen title={name} note={`${now.r} ${t('rakaat')}`} parts={PARTS.map((k) => [k, t(k)])} part={part} onPart={open} onBack={onBack} s={s} set={set} t={t} undo={undo} bar={<>
      {now.id ? <Button id="edit" variant="outline" className="px-4" onClick={() => setEditing(true)}><PencilIcon aria-hidden="true" />{t('edit')}</Button>
        : <Button id="savePreset" variant="outline" className="shrink px-4 leading-tight max-wide:max-w-[48%] max-wide:px-3 max-wide:text-sm" onClick={() => setSaving(true)}><BookmarkPlusIcon aria-hidden="true" />{t('savePlan')}</Button>}
      <div ref={setPages} className="flex justify-center empty:hidden max-wide:order-first max-wide:basis-full" />
      <Button id="begin" size="lg" className="shrink px-5 leading-tight max-wide:min-h-12 max-wide:flex-1 wide:min-w-56 short:min-h-11" onClick={onBegin} disabled={busy}><PlayIcon aria-hidden="true" className="fill-current rtl:-scale-x-100" />{busy ? t('loading') : t('begin', { s: name })}</Button>
    </>}>
      {failed && <p role="alert" className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">{t('loadFail')}</p>}
      {part === 'rakaat' && <>
        <div role="group" aria-label={t('surahsOnly')} className="flex shrink-0 justify-center gap-2 max-wide:gap-1.5">
          {quick.map(([k, Icon, run]) => <Button key={k} id={k} variant="outline" className="shrink rounded-full px-4 text-sm leading-tight max-wide:flex-1 max-wide:gap-1.5 max-wide:px-2.5" onClick={run}><Icon aria-hidden="true" className="size-4 max-wide:hidden" />{t(k)}</Button>)}
        </div>
        <Tiles key={wide ? 'doors' : 'rows'} t={t} slot={slot} fill items={plan} minW={wide ? (innerHeight < 28 * rem() && plan.some((r) => r.length > 1) ? 16 : 10) : 99} minH={wide ? 17 : 3.7} gap={wide ? .75 : .5} maxCols={4} render={(picks, r, { w, h }) => {
          const Rakaat = wide ? RakaatDoor : RakaatRow
          return <Rakaat key={r} r={r} picks={picks} w={w} h={h} pace={s.pace} lang={document.documentElement.lang} t={t} onPick={(j) => setPicking({ r, j })} onRemove={(j) => { keepUndo(); change((x) => { x[r].splice(j, 1) }) }} />
        }} />
      </>}
      {part === 'readings' && <Flow t={t} slot={slot} minW={19}>
        <Panel title={t('show')}>
          <Choice label={t('show')} value={preset} items={[['all', t('everything')], ['surah', t('surahsOnly')]]} onChange={(v) => edit({ show: { ...showAll(v === 'all'), ...(own && v === 'all' && { qunut: now.show.qunut }) } })} />
          {shows.map((k) => <Check key={k} id={`show-${k}`} on={now.show[k]} set={(v) => edit({ show: { ...now.show, [k]: v } })}>{showText[k]}</Check>)}
        </Panel>
        <Panel title={t('after')}>{AFTERS.map((k) => <Check key={k} id={`after-${k}`} on={now.after.includes(k)} set={(v) => edit({ after: AFTERS.filter((x) => (x === k ? v : now.after.includes(x))) })}>{afterName(k, t)}</Check>)}</Panel>
        <Panel title={t('each')}>
          <div dir="ltr" className="grid grid-cols-[repeat(auto-fit,minmax(4.2rem,1fr))] gap-y-3">
            {route.map(([pose, name], i) => <div key={i} className="flex flex-col justify-end gap-1 text-center"><svg viewBox="0 0 110 114" className="mx-auto block h-16" aria-hidden="true"><Body pose={pose} color="var(--ink)" /></svg><span className="text-sm leading-tight wrap-anywhere">{name}</span></div>)}
          </div>
        </Panel>
      </Flow>}
      {picking && <SurahPicker rakaat={picking.r + 1} current={plan[picking.r][picking.j]} t={t} onClose={() => setPicking(null)} onPick={(p) => { change((x) => { x[picking.r][picking.j] = p }); setPicking(null) }} />}
      {saving && <NewSolat title={t('savePlan')} rakaat={false} t={t} onClose={() => setSaving(false)} onSave={(name) => { set((o) => savePreset(o, { ...planOf(o), name })); setUndo(null); setSaving(false) }} />}
      {editing && now.id && <SolatDetails plan={now} edit={edit} t={t} onClose={() => setEditing(false)} onRemove={() => { keepUndo(); setEditing(false); set((o) => removePreset(o, now.id)) }} />}
    </Screen>
  )
}
