import { useState } from 'react'
import { BookmarkPlusIcon, CopyIcon, HistoryIcon, PencilIcon, PlayIcon, ShuffleIcon, SparklesIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { Leave } from '@/components/ui/dialog'
import { Body } from '@/components/Figure'
import { NewSolat } from '@/components/NewSolat'
import { Flow } from '@/components/Pages'
import { Check, Choice, Panel } from '@/components/Panel'
import { RakaatList, SeriesList } from '@/components/Rakaat'
import { Screen, useParts } from '@/components/Screen'
import { SolatDetails } from '@/components/SolatDetails'
import { SurahPicker } from '@/components/SurahPicker'
import { afterName, AFTERS, isJenazah, partsOf, planName, planNote, randomRows, randomSeries, shortRows, shortSeries, SHOWS, surahOf, withRows, type Pick, type Plan, type Pose } from '@/lib/solat'
import { changePlan, lastRows, planOf, removePreset, savePreset, showAll, type SetSettings, type Settings } from '@/lib/settings'
import { useUndo } from '@/lib/undo'
import type { T } from '@/lib/i18n'

const PARTS = ['rakaat', 'readings'] as const, ONE = ['readings'] as const // nothing to plan for jenazah

export function Planner({ s, set, t, onBegin, onBack, busy, failed }: { s: Settings; set: SetSettings; t: T; onBegin: () => void; onBack: () => void; busy: boolean; failed: boolean }) {
  const [picking, setPicking] = useState<{ k: number; r: number; j: number } | null>(null)
  const [saving, setSaving] = useState(false), [editing, setEditing] = useState(false)
  const [undo, setUndo] = useUndo()
  const jenazah = isJenazah(planOf(s).solat), { part, open } = useParts<(typeof PARTS)[number]>(jenazah ? ONE : PARTS, 'rakaat', t), [slot, setPages] = useState<HTMLElement | null>(null)
  const now = planOf(s), row = now.series, parts = partsOf(now), name = planName(now, t), own = now.solat === null
  const edit = (x: Partial<Omit<Plan, 'id' | 'solat'>>) => set((o) => changePlan(o, x))
  const change = (k: number, f: (p: Pick[][]) => void) => {
    const all = row ? parts.map((x) => x.rows.map((r) => [...r])) : [now.rows.map((r) => [...r])]
    f(all[k]); edit(row ? { series: withRows(row, all) } : { rows: all[0] })
  }
  const keepUndo = () => { const { plans, presets, preset, recent } = s; setUndo(() => set({ plans, presets, preset, recent })) }
  const shows = SHOWS.filter((k) => k !== 'qunut' || own || now.solat === 'subuh')
  // Qunut in a solat of one's own is a separate choice, so "Everything" leaves it as it is.
  const preset = shows.every((k) => now.show[k] || (own && k === 'qunut')) ? 'all' : shows.every((k) => now.show[k] === (k === 'surah')) ? 'surah' : ''
  const showText = { iftitah: t('p_iftitah'), fatihah: surahOf(1).name, surah: t('r_surah'), ruku: t('r_ruku'), sujud: t('r_sujud'), tahiyat: t('r_tahiyat'), doa: t('r_doa'), qunut: t(own ? 'lastQunut' : 'r_qunut') }
  const route: [Pose, string][] = [['takbir', 'Takbir'], ['stand', t('sUp')], ['ruku', t('p_ruku')], ['rise', t('p_itidal')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')], ['sujud', t('p_sujud')], ['sit', t('s_sitting')]]
  // One press fills every rakaat. The surahs there before can be put back.
  const fill = (rows: Pick[][]) => { keepUndo(); edit({ rows: now.rows.map((_, i) => rows[i] ?? []) }) }
  const before = lastRows(s), fillAll = (all: Pick[][][]) => { keepUndo(); edit({ series: withRows(row!, all) }) }
  const quick = row ? [
    ['qShort', SparklesIcon, () => fillAll(shortSeries(now))], ['qRandom', ShuffleIcon, () => fillAll(randomSeries(now))],
    ['qSame', CopyIcon, () => fillAll(parts.map((x) => (x.solat ? x.rows : parts[0].rows)))], // Witir keeps its own
  ] as const : [['qShort', SparklesIcon, () => fill(shortRows(now))], ...(before ? [['qLast', HistoryIcon, () => fill(before)] as const] : []), ['qRandom', ShuffleIcon, () => fill(randomRows(now))]] as const

  return (
    <Screen title={name} note={planNote(now, t)} parts={(jenazah ? ONE : PARTS).map((k) => [k, t(k)])} part={part} onPart={open} onBack={onBack} s={s} set={set} t={t} undo={undo} tools={part === 'rakaat' && <div data-row role="group" aria-label={t('surahsOnly')} className="flex shrink-0 justify-center gap-2 max-wide:gap-1.5">
          {quick.map(([k, Icon, run]) => <Button key={k} id={k} variant="outline" className="shrink text-sm max-wide:flex-1 max-wide:gap-1.5 max-wide:has-[>svg]:px-2 max-wide:max-tall:has-[>svg]:px-1 max-wide:max-tall:py-1 max-wide:max-tall:text-xs" onClick={run}><Icon aria-hidden="true" className="size-4 max-wide:hidden" />{t(k)}</Button>)}
        </div>} bar={<>
      {now.id ? <Button id="edit" variant="outline" onClick={() => setEditing(true)}><PencilIcon aria-hidden="true" /><span className="max-wide:max-tall:sr-only">{t('edit')}</span></Button>
        : jenazah ? <span /> : <Button id="savePreset" variant="outline" className="shrink max-wide:max-w-[48%] max-wide:px-3 max-wide:text-sm" onClick={() => setSaving(true)}><BookmarkPlusIcon aria-hidden="true" /><span className="max-wide:max-tall:sr-only">{t('savePlan')}</span></Button>}
      <div ref={setPages} className="flex justify-center empty:hidden max-wide:order-first max-wide:basis-full" />
      <Button id="begin" size="lg" className="shrink max-wide:min-h-12 max-wide:flex-1 wide:min-w-56 short:min-h-11" onClick={onBegin} disabled={busy}><PlayIcon aria-hidden="true" className="fill-current rtl:-scale-x-100" />{busy ? t('loading') : t('begin', { s: name })}</Button>
    </>}>
      {failed && <Alert className="block font-medium">{t('loadFail')}</Alert>}
      {part === 'rakaat' && (row ? <SeriesList key={now.id} parts={parts} pace={s.pace} lang={document.documentElement.lang} t={t} onPick={(k, r, j) => setPicking({ k, r, j })} slot={slot} />
        : <RakaatList key={now.id || now.solat} plan={parts[0].rows} pace={s.pace} lang={document.documentElement.lang} t={t} onPick={(r, j) => setPicking({ k: 0, r, j })} slot={slot} />)}
      {part === 'readings' && jenazah && <Flow t={t} slot={slot} minW={19}><Panel title={t('order')}>
        <ol className="grid list-decimal gap-2 ps-6 leading-snug marker:text-muted-foreground">{[`${t('p_takbir')}: ${surahOf(1).name}`, `${t('takbirN', { n: 2 })}: ${t('p_selawat')}`, `${t('takbirN', { n: 3 })}: ${t('p_mayat')}`, `${t('takbirN', { n: 4 })}: ${t('p_mayat')}`, t('p_salam')].map((x) => <li key={x}>{x}</li>)}</ol>
      </Panel></Flow>}
      {part === 'readings' && !jenazah && <Flow t={t} slot={slot} minW={19}>
        <Panel title={t('show')}>
          <Choice label={t('show')} value={preset} items={[['all', t('everything')], ['surah', t('surahsOnly')]]} onChange={(v) => edit({ show: { ...showAll(v === 'all'), ...(own && v === 'all' && { qunut: now.show.qunut }) } })} />
          {shows.map((k) => <Check key={k} id={`show-${k}`} on={now.show[k]} set={(v) => edit({ show: { ...now.show, [k]: v } })}>{showText[k]}</Check>)}
        </Panel>
        <Panel title={t('after')}>
          {row && <Choice label={t('after')} value={now.afterEach ? 'each' : 'last'} items={[['last', t('afterLast')], ['each', t('afterEach')]]} onChange={(v) => edit({ afterEach: v === 'each' })} />}
          {AFTERS.map((k) => <Check key={k} id={`after-${k}`} on={now.after.includes(k)} set={(v) => edit({ after: AFTERS.filter((x) => (x === k ? v : now.after.includes(x))) })}>{afterName(k, t)}</Check>)}</Panel>
        <Panel title={t('each')}>
          <div dir="ltr" className="grid grid-cols-[repeat(auto-fit,minmax(4.2rem,1fr))] gap-y-3">
            {route.map(([pose, name], i) => <div key={i} className="flex flex-col justify-end gap-1 text-center"><svg viewBox="0 0 110 114" className="mx-auto block h-16" aria-hidden="true"><Body pose={pose} color="var(--ink)" /></svg><span className="text-sm leading-tight wrap-anywhere">{name}</span></div>)}
          </div>
        </Panel>
      </Flow>}
      <Leave>{picking && <SurahPicker of={row && t('solatN', { n: picking.k + 1 })} rakaat={picking.r + 1} current={parts[picking.k].rows[picking.r][picking.j]} t={t} onClose={() => setPicking(null)} onRemove={() => { keepUndo(); change(picking.k, (x) => { x[picking.r].splice(picking.j, 1) }); setPicking(null) }} onPick={(p) => { change(picking.k, (x) => { x[picking.r][picking.j] = p }); setPicking(null) }} />}</Leave>
      <Leave>{saving && <NewSolat title={t('savePlan')} kind="name" t={t} onClose={() => setSaving(false)} onSave={({ name }) => { set((o) => savePreset(o, { ...planOf(o), name })); setUndo(null); setSaving(false) }} />}</Leave>
      <Leave>{editing && now.id && <SolatDetails plan={now} edit={edit} t={t} onClose={() => setEditing(false)} onRemove={() => { keepUndo(); setEditing(false); set((o) => removePreset(o, now.id)) }} />}</Leave>
    </Screen>
  )
}
