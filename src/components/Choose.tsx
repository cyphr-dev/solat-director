import { useState } from 'react'
import { BookmarkIcon, HistoryIcon, ListPlusIcon, PlusIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Item } from '@/components/ui/item'
import { Leave } from '@/components/ui/dialog'
import { horizon, SolatDoor } from '@/components/Hall'
import { NewSolat } from '@/components/NewSolat'
import { Nothing } from '@/components/Nothing'
import { rem, Tiles } from '@/components/Pages'
import { Screen, useParts } from '@/components/Screen'
import { cn } from '@/lib/utils'
import { CHECKED, pickLabel, planName, planNote, planPicks, OTHERS, SOLAT, solatName, solatSize, surahOf, type Plan, type SolatId } from '@/lib/solat'
import { recentPlan, removePreset, savePreset, type SetSettings, type Settings } from '@/lib/settings'
import { useTimes } from '@/components/SolatTimes'
import { useUndo } from '@/lib/undo'
import type { T } from '@/lib/i18n'

/** A solat that can be opened again, with its surahs. */
function Card({ plan, note, label, kind, onOpen, onRemove, t }: { plan: Plan; note: string; label: string; kind: string; onOpen: () => void; onRemove: () => void; t: T }) {
  const picks = planPicks(plan)
  return (
    <div className="relative min-w-0">
      <Item asChild variant="outline" className="size-full flex-col flex-nowrap items-stretch gap-0 overflow-hidden bg-card px-4 py-3 leading-snug shadow-xs"><button data-card={kind} onClick={onOpen}>
        <span className="w-full pe-10"><span dir="auto" className="line-clamp-3 font-title text-lg/tight font-bold lining-nums wrap-anywhere">{planName(plan, t)}</span></span><span className="line-clamp-1 pe-8 text-sm text-muted-foreground">{note}</span>
        <span lang="ar" dir="rtl" className="mt-auto line-clamp-1 w-full font-quran text-xl leading-loose">{picks.map((p) => surahOf(p.s).ar).join('، ')}</span>
        <span dir="ltr" className="line-clamp-1 text-sm">{picks.map(pickLabel).join(', ')}</span>
      </button></Item>
      <Button variant="ghost" size="icon" className="absolute end-0 top-0" aria-label={t('remove', { s: label })} onClick={onRemove}><XIcon /></Button>
    </div>
  )
}

/** The way in to one of the usual solat, the five daily ones each under its own sky. The one whose time it is, or else the next one, has a tag below its Arabic name. */
function Door({ id, ar, sky, r, tag, h, onOpen, t }: { id: SolatId; ar?: string; sky?: SolatId; r: number; tag?: 'nowTag' | 'nextTag'; h: number; onOpen: () => void; t: T }) {
  return (
    <Button variant="ghost" data-solat={id} data-sky={sky ?? (ar && id)} data-lit={tag} aria-current={tag === 'nowTag' || undefined} onClick={onOpen} className={cn('group relative isolate h-full min-w-0 flex-col justify-start gap-0 border-0! px-1 pt-0 pb-3 font-normal text-white hover:bg-transparent hover:text-white focus-visible:ring-0 dark:hover:bg-transparent', tag && '[--door:var(--cue)] [--door-w:2.5] [:root[data-contrast]_&]:[--door-w:4]')}>
      <SolatDoor id={sky ?? id} clear={tag ? 6 * rem() : 0} />
      {ar && h > (tag ? 11 : 9.5) * rem() && <span lang="ar" aria-hidden="true" className={cn('on-sky absolute font-[Amiri]', h > 14 * rem() ? 'text-4xl/[1.4]' : 'text-2xl/[1.4]')} style={id === 'maghrib' ? { top: '14%' } : { bottom: Math.max(h - horizon(h) + h * .03, tag ? 6.1 * rem() : 0) }}>{ar}</span>}
      <span className="mt-auto flex w-full flex-col items-center leading-tight">
        {tag && <Badge className="mb-1.5">{t(tag)}</Badge>}
        <span className="max-w-full font-title text-base font-bold wrap-anywhere hyphens-auto wide:text-lg">{solatName(id, t)}</span><span className="text-sm">{r} {t('rakaat')}</span>
      </span>
    </Button>
  )
}

const NEW = [['one', 'custom', PlusIcon], ['row', 'row', ListPlusIcon]] as const
export type ChoosePart = 'usual' | 'others' | 'mine' | 'recent'
const PARTS: ChoosePart[] = CHECKED ? ['usual', 'others', 'mine', 'recent'] : ['usual', 'mine', 'recent']

/** Choose what to pray: one of the usual solat, one the user made, or one begun before. */
export function Choose({ s, set, t, start, onPart, onPlan, onBack }: { s: Settings; set: SetSettings; t: T; start: ChoosePart; onPart: (p: ChoosePart) => void; onPlan: () => void; onBack: () => void }) {
  const [undo, setUndo] = useUndo(), [adding, setAdding] = useState<'one' | 'row' | null>(null)
  const { part, last, past, open } = useParts<ChoosePart>(PARTS, start, t)
  const turn = useTimes(s, set).got?.turn
  const leave = (x: Partial<Settings>) => { onPart(part); set(x); onPlan() }
  const when = (at: number) => { try { return new Intl.DateTimeFormat(s.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(at) } catch { return new Date(at).toLocaleString() } }
  const recent = s.recent.flatMap((x) => { const plan = recentPlan(s, x); return plan ? [{ x, plan }] : [] })
  const tiles = { t, past, last }, tall = (plans: Plan[]) => { const n = Math.max(0, ...plans.map((p) => planName(p, t).length)); return n > 30 ? 11.5 : n > 20 ? 10 : 8.5 } // a long name takes more lines
  const news = NEW.map(([k, name, Icon]) => <Button key={k} id={name} variant="outline" className="min-h-11 min-w-0 shrink-0" onClick={() => setAdding(k)}><Icon aria-hidden="true" />{t(name)}</Button>)
  return (
    <Screen title={t('choose')} parts={PARTS.map((k) => [k, t(k)])} part={part} onPart={open} onBack={onBack} s={s} set={set} t={t} undo={undo}>
      {part === 'usual' && <Tiles key="usual" {...tiles} fill shape={[1.5, 1.9]} items={SOLAT} at={Math.max(0, SOLAT.findIndex((x) => x.id === turn?.id))} minW={6.4} minH={7.5} maxCols={4} render={(x, _, { h }) => <Door key={x.id} id={x.id} ar={x.ar} sky={x.sky} r={x.r} h={h} tag={x.id === turn?.id ? (turn.on ? 'nowTag' : 'nextTag') : undefined} onOpen={() => leave({ solat: x.id, preset: '' })} t={t} />} />}
      {part === 'others' && <Tiles key="others" {...tiles} fill items={OTHERS} minW={9.5} minH={4.75} maxCols={4} render={(x) => (
        <Item key={x.id} asChild variant="outline" className="size-full flex-col flex-nowrap items-start justify-center gap-0 overflow-hidden bg-card px-4 py-1.5 leading-snug shadow-xs"><button data-solat={x.id} onClick={() => leave({ solat: x.id, preset: '' })}>
          <span className="line-clamp-2 w-full text-start font-title text-base/tight font-bold wrap-anywhere hyphens-auto wide:text-lg/tight">{solatName(x.id, t)}</span><span className="text-sm text-muted-foreground">{solatSize(x.id, x.r, t)}</span>
        </button></Item>)} />}
      {part === 'mine' && <>
        <Tiles key="mine" {...tiles} items={s.presets.length ? [null, ...s.presets] : []} empty={<Nothing icon={BookmarkIcon} title={t('noMineT')} text={t('noMine')}>{news}</Nothing>} minW={16} minH={tall(s.presets)} maxCols={4} render={(p) => (p
          ? <Card key={p.id} kind="preset" plan={p} note={planNote(p, t)} label={p.name} t={t} onOpen={() => leave({ preset: p.id })}
            onRemove={() => { const { presets, recent } = s; set((o) => removePreset(o, p.id)); setUndo(() => set({ presets, recent })) }} />
          : <div key="new" className="grid grid-rows-2 gap-2 *:h-full">{news}</div>)} />
      </>}
      {part === 'recent' && <>
        <Tiles key="recent" {...tiles} items={recent} empty={<Nothing icon={HistoryIcon} title={t('noRecentT')} text={t('noRecent')}><Button id="toUsual" variant="outline" onClick={() => open('usual')}>{t('choose')}</Button></Nothing>} minW={16} minH={tall(recent.map((x) => x.plan))} maxCols={4} render={({ x, plan }) => <Card key={x.at} kind="recent" plan={plan} note={when(x.at)} label={`${planName(plan, t)}, ${when(x.at)}`} t={t}
          onOpen={() => leave('preset' in x ? { preset: x.preset } : { solat: x.solat, preset: '', plans: { ...s.plans, [x.solat]: x.plan } })}
          onRemove={() => { const was = s.recent; set((o) => ({ recent: o.recent.filter((y) => y.at !== x.at) })); setUndo(() => set({ recent: was })) }} />} />
      </>}
      <Leave>{adding && <NewSolat title={t(adding === 'one' ? 'custom' : 'row')} kind={adding} t={t} onClose={() => setAdding(null)} onSave={(plan) => {
        set((o) => savePreset(o, plan)); onPart('mine')
        addEventListener('popstate', onPlan, { once: true }) // the closing dialog steps back in the browser's history first
        setAdding(null)
      }} />}</Leave>
    </Screen>
  )
}
