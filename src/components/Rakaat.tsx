import { useState } from 'react'
import { PlusIcon, RefreshCwIcon, XIcon } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { useSize } from '@/components/Hall'
import { rem, Tiles } from '@/components/Pages'
import { pickLabel, seconds, surahOf, type Pick } from '@/lib/solat'
import { cn } from '@/lib/utils'
import type { T } from '@/lib/i18n'

/** About how long, in tens of seconds and then in minutes. */
function time(sec: number, lang: string) {
  const [n, unit] = sec < 55 ? [Math.max(1, Math.round(sec / 10)) * 10, 'second'] : [Math.round(sec / 60), 'minute']
  return new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'short' }).format(n)
}

/** One surah. The whole card changes it. */
function Surah({ p, w, pace, lang, onPick, onRemove, t }: { p: Pick; w: number; pace: number; lang: string; onPick: () => void; onRemove: () => void; t: T }) {
  const u = rem(), note = `${t('ayat', { n: p.b - p.a + 1 })} · ${time(seconds(p, pace), lang)}`
  return (
    <div className="relative flex min-w-0">
      <button data-surah-card onClick={onPick} aria-label={`${t('change', { s: pickLabel(p) })}. ${note}`} className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 overflow-hidden rounded-xl bg-foreground/7 ps-3.5 pe-12 text-start leading-tight outline-none hover:bg-foreground/12 focus-visible:ring-[3px] focus-visible:ring-ring">
        <span className="min-w-0 flex-1"><span className="line-clamp-1 font-bold">{pickLabel(p)}</span><span className="line-clamp-1 text-sm text-soft">{note}</span></span>
        {w > 26 * u && <span lang="ar" className="shrink-0 font-quran text-2xl/[1.8]">{surahOf(p.s).ar}</span>}
        <span className={cn('flex shrink-0 items-center gap-1.5 rounded-full bg-foreground/10 py-1 text-sm font-bold group-hover:bg-foreground/18', w > 16 * u ? 'px-3' : 'px-2.5')}><RefreshCwIcon aria-hidden="true" className="size-3.5" />{t('swap')}</span>
      </button>
      <Button variant="ghost" size="icon" className="absolute end-0.5 top-1/2 size-11 -translate-y-1/2" aria-label={t('remove', { s: pickLabel(p) })} onClick={onRemove}><XIcon /></Button>
    </div>
  )
}

/** The number of a rakaat in a small arch. */
const Arch = ({ n, open }: { n: number; open: boolean }) => (
  <span className={cn('relative grid h-9 w-8 shrink-0 place-content-center pt-1 font-bold', open && 'text-primary-foreground')}>
    <svg viewBox="0 0 32 36" aria-hidden="true" className={cn('absolute inset-0 size-full', open ? 'fill-primary' : 'fill-foreground/12')}><path d="M0 33V17C0 7 10 6 16 0c6 6 16 7 16 17v16a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" /></svg><span className="relative">{n}</span>
  </span>
)

/** The rakaat of a solat, one open at a time so that they always fit. With little height they stand side by side, with the open one below. */
export function RakaatList({ plan, pace, lang, onPick, onRemove, t }: { plan: Pick[][]; pace: number; lang: string; onPick: (r: number, j: number) => void; onRemove: (r: number, j: number) => void; t: T }) {
  const [box, { w, h }] = useSize<HTMLDivElement>(), [open, setOpen] = useState('0'), u = rem()
  const n = plan.length, only = t('only', { s: surahOf(1).name }), tall = h / u
  const across = tall < n * 2.75 + 3.9, head = across ? 2.9 : Math.max(2.75, Math.min(3.6, (tall - 7.4) / n)), rest = tall - (across ? head + .5 : n * head) - .2
  const beside = across || rest < 7.2, room = rest - (across ? 0 : beside ? .6 : 4) // for the surahs of the open one
  return (
    <div ref={box} className="min-h-0 flex-1">
      {h > 0 && <Accordion type="single" collapsible={!across} value={open} onValueChange={setOpen} className={cn('mx-auto h-full max-w-[46rem]', across ? 'grid max-w-none grid-rows-[auto_1fr] gap-2' : 'h-auto divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card')} style={across ? { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` } : undefined}>
        {plan.map((picks, r) => {
          const on = open === String(r)
          const icon = beside && !!picks.length && w < 40 * u, name = t('addSurah')
          const add = <Button data-add={r + 1} variant={icon ? 'outline' : 'ghost'} size={icon ? 'icon' : 'default'} className={cn('shrink-0 text-sm leading-tight', !icon && 'px-3.5')} aria-label={icon ? name : undefined} onClick={() => onPick(r, picks.length)}><PlusIcon aria-hidden="true" className="size-4" />{!icon && name}</Button>
          return (
            <AccordionItem key={r} value={String(r)} data-rakaat={r + 1} className={cn('rounded-none border-x-0 border-t-0 bg-transparent last:border-b-0', across && 'contents')}>
              <AccordionTrigger aria-label={`${t('rakaatN', { n: r + 1 })}. ${picks.map(pickLabel).join(', ') || only}`} style={{ minHeight: `${head}rem` }} className={cn(across && 'justify-center gap-2 rounded-xl border border-line bg-card px-2 [&>svg:last-child]:hidden')}>
                <Arch n={r + 1} open={on} />
                {(!across || w > 38 * u) && <span className="shrink-0 text-lg font-bold">{t('rakaatN', { n: r + 1 })}</span>}
                {!across && <span className={cn('ms-auto line-clamp-1 min-w-0 text-end text-sm', picks.length ? 'font-bold' : 'text-soft', on && 'invisible')}>{picks.map(pickLabel).join(', ') || only}</span>}
              </AccordionTrigger>
              <AccordionContent className={cn('flex gap-1.5', beside || !picks.length ? 'items-center' : 'flex-col items-start', !across && 'px-3 pb-2.5')} {...(across && { style: { gridColumn: '1 / -1', gridRow: 2 } })}>
                {picks.length
                  ? <div className={cn('flex w-full min-w-0 flex-col', beside && 'flex-1')} style={{ height: `${Math.max(3, Math.min(room, picks.length * 4 - .4))}rem` }}><Tiles t={t} fill side items={picks} minW={99} minH={2.9} gap={.4} render={(p, j, { w }) => <Surah key={j} p={p} w={w} pace={pace} lang={lang} t={t} onPick={() => onPick(r, j)} onRemove={() => onRemove(r, j)} />} /></div>
                  : <p className="flex-1 ps-1 text-soft">{only}</p>}
                {add}
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>}
    </div>
  )
}
