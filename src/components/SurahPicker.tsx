import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SURAHS, surahOf, type Pick } from '@/lib/solat'
import type { T } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const OFTEN = [112, 113, 114, 109, 108, 103, 110, 107, 105, 106, 102, 97, 95, 94, 93, 87, 99, 67, 36, 32, 76]
const SORTED = [...OFTEN.map(surahOf), ...SURAHS.filter((s) => !OFTEN.includes(s.n))]

export function SurahPicker({ rakaat, current, onPick, onClose, t }: { rakaat: number; current?: Pick; onPick: (p: Pick) => void; onClose: () => void; t: T }) {
  const [q, setQ] = useState('')
  const [n, setN] = useState(current?.s)
  const [from, setFrom] = useState(String(current?.a ?? 1))
  const [to, setTo] = useState(String(current?.b ?? 1))
  const key = plain(q), hits = key ? SURAHS.filter((s) => String(s.n) === key || plain(s.name).includes(key)) : SORTED
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' }) }, []) // open at the surah in use
  const use = () => {
    const max = surahOf(n!).count, clamp = (v: string) => Math.min(max, Math.max(1, Math.round(+v) || 1))
    const a = clamp(from), b = clamp(to)
    onPick({ s: n!, a: Math.min(a, b), b: Math.max(a, b) })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')}>
        <DialogTitle>{t('pickTitle', { n: rakaat })}</DialogTitle>
        <Input id="q" type="search" autoComplete="off" placeholder={t('search')} aria-label={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <div ref={list} className="h-[min(46vh,420px)] shrink overflow-auto">
          {hits.map((s) => (
            <button key={s.n} data-surah={s.n} aria-pressed={s.n === n} onClick={() => { setN(s.n); setFrom('1'); setTo(String(s.count)) }}
              className={cn('grid min-h-13 w-full cursor-pointer grid-cols-[2.75rem_1fr_auto] items-center gap-2 rounded-xl px-3 text-start outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset', s.n === n && 'bg-linear-to-r from-(--s0) to-(--s1) text-white inset-ring-2 inset-ring-ring')}>
              <span>{s.n}</span><span className="font-bold">{s.name}<span className={cn('block text-sm font-normal', s.n !== n && 'text-soft')}>{t('ayat', { n: s.count })}</span></span><span lang="ar" className="font-quran text-2xl leading-relaxed">{s.ar}</span>
            </button>
          ))}
          {!hits.length && <p className="py-4">{t('none')}</p>}
        </div>
        {n && <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <Label htmlFor="from" className="flex-col items-start gap-1">{t('from')}<Input id="from" type="number" inputMode="numeric" min={1} max={surahOf(n).count} className="w-24" value={from} onChange={(e) => setFrom(e.target.value)} /></Label>
          <Label htmlFor="to" className="flex-col items-start gap-1">{t('to')}<Input id="to" type="number" inputMode="numeric" min={1} max={surahOf(n).count} className="w-24" value={to} onChange={(e) => setTo(e.target.value)} /></Label>
          <Button id="use" className="min-h-12 flex-1" onClick={use}>{t('use', { s: surahOf(n).name })}</Button>
        </div>}
      </DialogContent>
    </Dialog>
  )
}
