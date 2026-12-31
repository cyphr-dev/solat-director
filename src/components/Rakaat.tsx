import { PlusIcon, RefreshCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { GEO, StarBadge } from '@/components/Geometry'
import { useSize } from '@/components/Hall'
import { rem, Tiles } from '@/components/Pages'
import { pickLabel, seconds, surahOf, type Part, type Pick } from '@/lib/solat'
import { cn } from '@/lib/utils'
import type { T } from '@/lib/i18n'

/** About how long, in tens of seconds and then in minutes. */
function time(sec: number, lang: string) {
  const [n, unit] = sec < 55 ? [Math.max(1, Math.round(sec / 10)) * 10, 'second'] : [Math.round(sec / 60), 'minute']
  return new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'short' }).format(n)
}

/** One surah. The whole of it opens the list, to change it or take it out. */
function Surah({ p, w, pace, lang, onPick, t }: { p: Pick; w: number; pace: number; lang: string; onPick: () => void; t: T }) {
  const u = rem(), swap = w > 15 * u
  return (
    <Item asChild variant="muted" size="sm" className="min-w-0 flex-nowrap gap-2 overflow-hidden bg-muted px-3 py-0"><button data-surah-card onClick={onPick}>
      <ItemContent className="min-w-0 gap-0"><ItemTitle className="line-clamp-1">{pickLabel(p)}</ItemTitle><ItemDescription className="line-clamp-1">{t('ayat', { n: p.b - p.a + 1 })} · {time(seconds(p, pace), lang)}</ItemDescription></ItemContent>
      {w > 22 * u && <span lang="ar" aria-hidden="true" className="shrink-0 font-quran text-2xl/[1.6]">{surahOf(p.s).ar}</span>}
      <ItemActions className={swap ? undefined : 'sr-only'}><Badge variant="outline"><RefreshCwIcon aria-hidden="true" />{t('swap')}</Badge></ItemActions>
    </button></Item>
  )
}

/** The number of a rakaat in a small arch. */
const Arch = ({ n, on }: { n: number; on: boolean }) => (
  <span aria-hidden="true" className={cn('relative grid h-9 w-8 shrink-0 place-content-center pt-1 font-bold', on && 'text-primary-foreground')}>
    <svg viewBox="0 0 32 36" className={cn('absolute inset-0 size-full', on ? 'fill-primary' : 'fill-foreground/12')}><path d="M0 33V17C0 7 10 6 16 0c6 6 16 7 16 17v16a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" /></svg><span className="relative">{n}</span>
  </span>
)

interface List { pace: number; lang: string; t: T }
/** One rakaat with its surahs side by side. `of` names its solat, in a series. */
function Row({ picks, r, w, h, of, pace, lang, onPick, t }: List & { picks: Pick[]; r: number; w: number; h: number; of?: string; onPick: (j: number) => void }) {
  const u = rem(), cols = Math.floor((w / u - (w < 30 * u ? 7.2 : 13)) / 7.35), fits = cols * Math.floor((h / u - .3) / 2.95) >= picks.length // else one at a time, so that its name can be read
  const name = t('rakaatN', { n: r + 1 }), full = of ? `${of}, ${name}` : name
  const title = <>{GEO === 'b' ? <StarBadge on={!!picks.length}>{r + 1}</StarBadge> : <Arch n={r + 1} on={!!picks.length} />}<span className={cn('min-w-[5.4rem] shrink-0 text-lg font-semibold', w < 30 * u && (picks.length || of) && 'sr-only')}>{name}</span></>
  const row = 'min-w-0 flex-nowrap gap-2.5'
  return picks.length ? (
    <Item variant="outline" data-rakaat={r + 1} data-row role="group" aria-label={full} className={cn(row, 'items-stretch bg-card p-1 ps-2.5')}>
      <span className="flex items-center gap-2.5" aria-hidden="true">{title}</span>
      <Tiles t={t} fill side items={picks} minW={fits ? 7 : 99} minH={2.6} gap={.35} render={(p, j, { w }) => <Surah key={j} p={p} w={w} pace={pace} lang={lang} t={t} onPick={() => onPick(j)} />} />
      <Button data-add={r + 1} variant="ghost" size="icon" className="h-auto min-h-11 self-stretch" aria-label={`${t('addSurah')}, ${full}`} title={t('addSurah')} onClick={() => onPick(picks.length)}><PlusIcon aria-hidden="true" /></Button>
    </Item>
  ) : (
    <Item asChild variant="outline" className={cn(row, 'py-1 ps-2.5 pe-1')}><button data-rakaat={r + 1} data-row data-add={r + 1} aria-label={of && `${t('addSurah')}, ${full}`} onClick={() => onPick(0)}>
      {title}<span className="min-w-0 flex-1 text-muted-foreground">{t('only', { s: surahOf(1).name })}</span>
      {w > 26 * u ? <span className="text-sm">{t('addSurah')}</span> : <span className="sr-only">{t('addSurah')}</span>}<span className="grid size-11 shrink-0 place-content-center"><PlusIcon aria-hidden="true" className="size-5" /></span>
    </button></Item>
  )
}

/** The rakaat of a solat, a row for each. All are in sight at once. */
export function RakaatList({ plan, onPick, slot, ...list }: List & { plan: Pick[][]; onPick: (r: number, j: number) => void; slot: HTMLElement | null }) {
  const [box, { w, h }] = useSize<HTMLDivElement>(), u = rem(), n = plan.length
  const wide = w > 38 * u, low = h < n * 3.6 * u, many = plan.some((x) => x.length > (wide ? 3 : 1))
  return (
    <div ref={box} className="flex min-h-0 flex-1 flex-col">
      {h > 0 && <div className={cn('mx-auto flex min-h-0 w-full flex-1 flex-col', !low && 'max-w-[56rem]')} style={{ maxHeight: many ? undefined : `${n * 5}rem` }}>
        <Tiles t={list.t} slot={slot} fill items={plan} minW={low && wide ? 18 : 99} maxCols={2} minH={3.25} gap={.4} render={(picks, r, { w, h }) => <Row key={r} picks={picks} r={r} w={w} h={h} {...list} onPick={(j) => onPick(r, j)} />} />
      </div>}
    </div>
  )
}

/** The solat of a series, a card for each with its rakaat. */
export function SeriesList({ parts, onPick, slot, ...list }: List & { parts: Part[]; onPick: (k: number, r: number, j: number) => void; slot: HTMLElement | null }) {
  const [box, { h }] = useSize<HTMLDivElement>(), u = rem(), { t } = list, head = 2.25
  // On a low display, a solat of many rakaat goes on in the next card.
  const most = Math.max(1, Math.min(Math.max(...parts.map((x) => x.r)), Math.floor((h / u - head - .1) / 3.65)))
  const cards = parts.flatMap((x, k) => Array.from({ length: Math.ceil(x.r / most) }, (_, i) => ({ x, k, from: i * most, rows: x.rows.slice(i * most, (i + 1) * most) })))
  return (
    <div ref={box} className="flex min-h-0 flex-1 flex-col">{h > 0 && <Tiles t={t} slot={slot} fill items={cards} minW={21} maxCols={3} minH={head + most * 3.65} gap={.75} render={({ x, k, from, rows }, _, { w, h }) => {
      const name = t('solatN', { n: k + 1 }), each = Math.min(4.5 * u, (h - (head + .4 * (rows.length - 1)) * u) / rows.length)
      return (
        <section key={`${k}-${from}`} data-set={k + 1} aria-label={name} className="flex min-w-0 flex-col">
          <h2 className="flex shrink-0 items-center gap-2 px-1 text-lg font-bold" style={{ height: `${head}rem` }}>{name}{x.solat && <span className="font-sans text-base font-normal text-muted-foreground">{t(x.solat)}</span>}</h2>
          <div className="grid gap-[.4rem]" style={{ gridAutoRows: each }}>{rows.map((picks, i) => <Row key={i} picks={picks} r={from + i} w={w} h={each} of={name} {...list} onPick={(j) => onPick(k, from + i, j)} />)}</div>
        </section>
      )
    }} />}</div>
  )
}
