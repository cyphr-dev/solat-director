import { useState } from 'react'
import { SearchXIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Nothing } from '@/components/Nothing'
import { Tiles } from '@/components/Pages'
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SURAHS, surahOf, type Pick } from '@/lib/solat'
import type { T } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const OFTEN = [112, 113, 114, 109, 108, 103, 110, 107, 105, 106, 102, 97, 95, 94, 93, 87, 99, 67, 36, 32, 76]
const SORTED = [...OFTEN.map(surahOf), ...SURAHS.filter((s) => !OFTEN.includes(s.n))]

export function SurahPicker({ of, rakaat, current, onPick, onRemove, onClose, t }: { /** its solat, in a series */ of?: string; rakaat: number; current?: Pick; onPick: (p: Pick) => void; onRemove: () => void; onClose: () => void; t: T }) {
  const [q, setQ] = useState('')
  const [n, setN] = useState(current?.s)
  const [from, setFrom] = useState(String(current?.a ?? 1))
  const [to, setTo] = useState(String(current?.b ?? 1))
  const key = plain(q), hits = key ? SURAHS.filter((s) => String(s.n) === key || plain(s.name).includes(key)) : SORTED
  const use = () => {
    const max = surahOf(n!).count, clamp = (v: string) => Math.min(max, Math.max(1, Math.round(+v) || 1))
    const a = clamp(from), b = clamp(to)
    onPick({ s: n!, a: Math.min(a, b), b: Math.max(a, b) })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} className="h-[min(100dvh-24px,46rem)]">
        <DialogHeader className="gap-3 pe-0 short:flex-row short:items-center short:pe-12">
          <DialogTitle className="min-h-7 pe-10 short:min-h-0 short:max-w-1/2 short:pe-2 short:max-wide:sr-only">{of && `${of}: `}{t('pickTitle', { n: rakaat })}</DialogTitle>
          <Input id="q" type="search" autoComplete="off" placeholder={t('search')} aria-label={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </DialogHeader>
        {hits.length ? <Tiles items={hits} minW={16} minH={3.4} gap={.3} at={Math.max(0, hits.findIndex((s) => s.n === n))} reset={key} t={t} render={(s) => (
          <Item key={s.n} asChild size="sm" className={cn('min-w-0 flex-nowrap px-3 py-0', s.n === n && 'bg-accent text-accent-foreground')}><button data-surah={s.n} aria-pressed={s.n === n} onClick={() => { setN(s.n); setFrom('1'); setTo(String(s.count)); if (document.documentElement.hasAttribute('data-pad')) setTimeout(() => document.getElementById('use')?.focus()) /* with a remote, a second OK uses it */ }}>
            <ItemMedia className="w-8 translate-y-0! justify-start self-center!">{s.n}</ItemMedia>
            <ItemContent className="min-w-0 gap-0"><ItemTitle className="line-clamp-1">{s.name}</ItemTitle><ItemDescription>{t('ayat', { n: s.count })}</ItemDescription></ItemContent>
            <ItemActions><span lang="ar" className="font-quran text-2xl leading-relaxed whitespace-nowrap">{s.ar}</span></ItemActions>
          </button></Item>)} /> : <Nothing icon={SearchXIcon} text={t('none')} />}
        {n && <div className="flex shrink-0 flex-wrap items-end gap-3 border-t pt-3">
          <Label htmlFor="from" className="flex-col items-start gap-1 short:wide:flex-row short:wide:items-center short:wide:gap-2">{t('from')}<Input id="from" type="number" inputMode="numeric" min={1} max={surahOf(n).count} className="w-20" value={from} onChange={(e) => setFrom(e.target.value)} /></Label>
          <Label htmlFor="to" className="flex-col items-start gap-1 short:wide:flex-row short:wide:items-center short:wide:gap-2">{t('to')}<Input id="to" type="number" inputMode="numeric" min={1} max={surahOf(n).count} className="w-20" value={to} onChange={(e) => setTo(e.target.value)} /></Label>
          {current && <Button id="takeOut" variant="outline" className="min-h-12 shrink max-wide:flex-1 max-wide:text-sm" onClick={onRemove}><Trash2Icon aria-hidden="true" />{t('remove', { s: surahOf(current.s).name })}</Button>}
          <Button id="use" className="min-h-12 flex-1 max-wide:basis-full" onClick={use}>{t('use', { s: surahOf(n).name })}</Button>
        </div>}
      </DialogContent>
    </Dialog>
  )
}
