import { PlusIcon, RefreshCwIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Doorway, rise } from '@/components/Hall'
import { rem, Tiles } from '@/components/Pages'
import { pickLabel, seconds, surahOf, type Pick } from '@/lib/solat'
import { cn } from '@/lib/utils'
import type { T } from '@/lib/i18n'

interface Props { r: number; picks: Pick[]; w: number; h: number; pace: number; lang: string; onPick: (j: number) => void; onRemove: (j: number) => void; t: T }

/** About how long, in tens of seconds and then in minutes. */
function time(sec: number, lang: string) {
  const [n, unit] = sec < 55 ? [Math.max(1, Math.round(sec / 10)) * 10, 'second'] : [Math.round(sec / 60), 'minute']
  return new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'short' }).format(n)
}

/** One surah. The whole card changes it. */
function Surah({ p, w, h, pace, lang, onPick, onRemove, t }: { p: Pick; w: number; h: number; pace: number; lang: string; onPick: () => void; onRemove: () => void; t: T }) {
  const u = rem(), tall = h > 10 * u, note = `${t('ayat', { n: p.b - p.a + 1 })} · ${time(seconds(p, pace), lang)}`
  const swap = <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-bold group-hover:bg-white/25"><RefreshCwIcon aria-hidden="true" className="size-3.5" />{t('swap')}</span>
  return (
    <div className="relative flex min-w-0">
      <button data-surah-card onClick={onPick} aria-label={`${t('change', { s: pickLabel(p) })}. ${note}`} className={cn('group flex min-w-0 flex-1 cursor-pointer items-center overflow-hidden rounded-2xl bg-[#0a1026]/55 text-start leading-tight inset-ring inset-ring-white/20 outline-none hover:bg-[#0a1026]/70 focus-visible:ring-[3px] focus-visible:ring-white', tall ? 'flex-col justify-center gap-1 px-3 text-center' : 'gap-2 ps-3.5 pe-11')}>
        {tall && <span lang="ar" className="max-w-full truncate font-quran text-4xl/[1.8]">{surahOf(p.s).ar}</span>}
        <span className="min-w-0 max-w-full flex-1 data-tall:flex-none" data-tall={tall || undefined}><span className={cn('line-clamp-1 font-bold', tall && 'text-lg')}>{pickLabel(p)}</span><span className="line-clamp-1 text-sm text-white/85">{note}</span></span>
        {tall ? <span className="mt-2">{swap}</span> : w > 17 * u ? swap : <span className="grid size-7 shrink-0 place-content-center rounded-full bg-white/15"><RefreshCwIcon aria-hidden="true" className="size-3.5" /></span>}
      </button>
      <Button variant="ghost" size="icon" className={cn('absolute end-0 size-11 focus-visible:ring-white', tall ? 'top-0' : 'top-1/2 -translate-y-1/2')} aria-label={t('remove', { s: pickLabel(p) })} onClick={onRemove}><XIcon /></Button>
    </div>
  )
}

const Surahs = ({ picks, onPick, onRemove, ...x }: Props) => (
  <Tiles t={x.t} fill side items={picks} minW={99} minH={3} gap={.4} render={(p, j, { w, h }) => <Surah key={j} {...x} p={p} w={w} h={h} onPick={() => onPick(j)} onRemove={() => onRemove(j)} />} />
)

/** A rakaat as a doorway, where there is room for them side by side. One without a surah stays in the background. */
export function RakaatDoor(x: Props) {
  const { r, picks, w, h, t } = x, low = h < 16 * rem(), empty = !picks.length
  return (
    <div data-rakaat={r + 1} className="relative isolate flex min-w-0 flex-col items-stretch gap-1.5 px-4 pb-3 text-center text-white" style={{ paddingTop: rise(w, h) * (low ? .36 : .42) + 8 }}>
      <Doorway seed={r} className={cn(empty && 'brightness-[.62] saturate-[.6]')} />
      <h2 className="font-title text-2xl leading-tight font-bold">{t('rakaatN', { n: r + 1 })}</h2>
      {empty ? <p className="on-sky my-auto text-lg leading-tight">{t('only', { s: surahOf(1).name })}</p>
        : <>{!low && <p className="leading-tight"><span lang="ar" className="font-quran text-lg leading-relaxed">{surahOf(1).ar}</span> {surahOf(1).name}</p>}<Surahs {...x} /></>}
      <Button data-add={r + 1} variant="ghost" className="mx-auto rounded-full bg-[#0a1026]/45 px-4 text-sm leading-tight hover:bg-[#0a1026]/80 focus-visible:ring-white" onClick={() => x.onPick(picks.length)}><PlusIcon aria-hidden="true" className="size-4" />{t('addSurah')}</Button>
    </div>
  )
}

/** A rakaat as a row, so that a whole solat fits on a phone. On a short one, all on one line. */
export function RakaatRow(x: Props) {
  const { r, picks, h, t } = x, empty = !picks.length, line = h < 6.2 * rem()
  const title = <div className={cn('min-w-0 leading-tight', (empty || !line) && 'flex-1')}><h2 className={cn('on-sky font-title leading-tight font-bold', line ? 'text-lg' : 'text-xl')}>{t('rakaatN', { n: r + 1 })}</h2>{empty && <p className="on-sky text-sm">{t('only', { s: surahOf(1).name })}</p>}</div>
  const add = line && !empty
    ? <Button data-add={r + 1} variant="ghost" size="icon" className="focus-visible:ring-white" aria-label={`${t('addSurah')}, ${t('rakaatN', { n: r + 1 })}`} onClick={() => x.onPick(picks.length)}><PlusIcon aria-hidden="true" /></Button>
    : <Button data-add={r + 1} variant="ghost" className="shrink px-3 py-1 text-sm leading-tight focus-visible:ring-white" onClick={() => x.onPick(picks.length)}><PlusIcon aria-hidden="true" className="size-4" />{t('addSurah')}</Button>
  return (
    <div data-rakaat={r + 1} className={cn('relative isolate flex min-w-0 overflow-hidden rounded-2xl p-1.5 text-white', line || empty ? 'items-center gap-1.5 ps-3.5' : 'flex-col gap-0.5')}>
      <i aria-hidden="true" className={cn('skyline absolute inset-0 -z-10', empty && 'brightness-[.62] saturate-[.6]')} />
      {line || empty ? <>{title}{!empty && <div className="flex min-w-0 flex-1 self-stretch"><Surahs {...x} /></div>}{add}</> : <><div className="flex shrink-0 items-center gap-2 ps-2">{title}{add}</div><Surahs {...x} /></>}
    </div>
  )
}
